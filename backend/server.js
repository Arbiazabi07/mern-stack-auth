const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const mysql = require('mysql2');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const multer = require('multer');
const cloudinary = require('cloudinary').v2;
const fs = require('fs');
const path = require('path');

dotenv.config();

const app = express();
const JWT_SECRET = process.env.JWT_SECRET || 'secret123';
const JWT_EXPIRE = process.env.JWT_EXPIRE || '7d';
const EMAIL_PASS = process.env.EMAIL_PASS || process.env.EMAIL_PASSWORD || '';
const EMAIL_ENABLED = Boolean(process.env.EMAIL_USER && EMAIL_PASS);
const CLOUDINARY_ENABLED = Boolean(
    process.env.CLOUDINARY_URL ||
    (process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET)
);
const STORAGE_DIR = path.join(__dirname, 'storage');
const LOCAL_UPLOAD_DIR = path.join(STORAGE_DIR, 'uploads', 'products');
const EMAIL_OUTBOX_FILE = path.join(STORAGE_DIR, 'email-outbox.jsonl');

fs.mkdirSync(LOCAL_UPLOAD_DIR, { recursive: true });
if (!fs.existsSync(EMAIL_OUTBOX_FILE)) {
    fs.mkdirSync(STORAGE_DIR, { recursive: true });
    fs.writeFileSync(EMAIL_OUTBOX_FILE, '', 'utf8');
}

if (process.env.CLOUDINARY_URL) {
    cloudinary.config({ secure: true, cloudinary_url: process.env.CLOUDINARY_URL });
} else if (CLOUDINARY_ENABLED) {
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET
    });
}

// Middleware
app.use(cors({
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
}));
app.use(express.json());
app.use('/storage', express.static(STORAGE_DIR));
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024 } });

// Email configuration
const transporter = nodemailer.createTransport(
    process.env.SMTP_HOST
        ? {
            host: process.env.SMTP_HOST,
            port: Number(process.env.SMTP_PORT || 587),
            secure: String(process.env.SMTP_SECURE || 'false') === 'true',
            auth: {
                user: process.env.EMAIL_USER || '',
                pass: EMAIL_PASS
            }
        }
        : {
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER || '',
                pass: EMAIL_PASS
            }
        }
);

const getBaseUrl = (req) => `${req.protocol}://${req.get('host')}`;

const escapeHtml = (s) =>
    String(s ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

const sendEmailWithFallback = async (payload) => {
    if (EMAIL_ENABLED) {
        try {
            await transporter.sendMail(payload);
            return { sent: true, mode: 'smtp', message: 'Email sent successfully' };
        } catch (error) {
            const record = { ...payload, sentAt: new Date().toISOString(), mode: 'fallback', reason: error.message };
            fs.appendFileSync(EMAIL_OUTBOX_FILE, `${JSON.stringify(record)}\n`, 'utf8');
            return { sent: false, mode: 'fallback', message: `SMTP failed, saved to local outbox: ${error.message}` };
        }
    }

    const record = { ...payload, sentAt: new Date().toISOString(), mode: 'fallback', reason: 'Email credentials missing' };
    fs.appendFileSync(EMAIL_OUTBOX_FILE, `${JSON.stringify(record)}\n`, 'utf8');
    return { sent: false, mode: 'fallback', message: 'Email credentials missing, saved to local outbox' };
};

// Database connection
const pool = mysql.createPool({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'greenroute_db',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

const promisePool = pool.promise();

const ROUTE_EMISSIONS = {
    DIESEL_KG_PER_KM: 0.6, // 600g / km
    GREEN_KG_PER_KM: 0.04  // 40g / km
};

/** When false, skip Nominatim/OSRM and use local hash coords (offline / no network). */
const EXTERNAL_ROUTING_ENABLED = String(process.env.DISABLE_EXTERNAL_ROUTING || '').toLowerCase() !== 'true';

/** Nominatim: max one request per second (policy). */
let nominatimNextAllowedAt = 0;
const GEO_CACHE = new Map();
const GEO_TTL_MS = 30 * 24 * 60 * 60 * 1000;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const normalizeIndianPincode = (p) => {
    const d = String(p ?? '').replace(/\D/g, '').slice(0, 6);
    return d.length === 6 && d !== '000000' ? d : null;
};

const pincodeToApproxLatLon = (pincode) => {
    const d = normalizeIndianPincode(pincode);
    if (!d) return null;
    const n = parseInt(d, 10);
    // Deterministic pseudo-coordinates spread across India's bounding box (demo-grade, not survey-accurate).
    const lat = 6.5 + ((n * 7919) % 1000000) / 1000000 * 31;
    const lon = 68 + ((n * 7907) % 1000000) / 1000000 * 30;
    return { lat, lon };
};

const haversineKm = (a, b) => {
    const R = 6371;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(b.lat - a.lat);
    const dLon = toRad(b.lon - a.lon);
    const la1 = toRad(a.lat);
    const la2 = toRad(b.lat);
    const h =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
};

/** Stable nearest-neighbor ordering of artisan stops from the buyer point (route-sequence heuristic). */
const orderStopsNearestNeighbor = (buyerCoord, artisanCoords) => {
    const remaining = artisanCoords.map((c) => ({ c }));
    const ordered = [];
    let current = buyerCoord;
    while (remaining.length) {
        let bestJ = 0;
        let bestD = Infinity;
        for (let j = 0; j < remaining.length; j++) {
            const dk = haversineKm(current, remaining[j].c);
            if (dk < bestD) {
                bestD = dk;
                bestJ = j;
            }
        }
        const [picked] = remaining.splice(bestJ, 1);
        ordered.push(picked.c);
        current = picked.c;
    }
    return ordered;
};

/**
 * OpenStreetMap Nominatim: postalcode → lat/lon (respect usage policy + cache).
 */
const geocodeIndianPincode = async (pincode) => {
    const p = normalizeIndianPincode(pincode);
    if (!p) return null;
    const cached = GEO_CACHE.get(p);
    if (cached && Date.now() - cached.t < GEO_TTL_MS) {
        return { lat: cached.lat, lon: cached.lon, source: cached.source, fromCache: true };
    }

    if (!EXTERNAL_ROUTING_ENABLED) {
        const fb = pincodeToApproxLatLon(p);
        if (!fb) return null;
        GEO_CACHE.set(p, { lat: fb.lat, lon: fb.lon, t: Date.now(), source: 'hash_fallback' });
        return { lat: fb.lat, lon: fb.lon, source: 'hash_fallback', fromCache: false };
    }

    const now = Date.now();
    const wait = Math.max(0, nominatimNextAllowedAt - now);
    if (wait > 0) await sleep(wait);
    nominatimNextAllowedAt = Date.now() + 1100;

    const url = `https://nominatim.openstreetmap.org/search?postalcode=${encodeURIComponent(p)}&countrycodes=in&format=json&limit=1`;
    try {
        const controller = new AbortController();
        const tid = setTimeout(() => controller.abort(), 10000);
        const res = await fetch(url, {
            headers: {
                Accept: 'application/json',
                'User-Agent':
                    process.env.NOMINATIM_USER_AGENT ||
                    'GreenRoute/1.0 (https://github.com/greenroute; carbon estimate demo)'
            },
            signal: controller.signal
        });
        clearTimeout(tid);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        if (data && data[0]) {
            const lat = parseFloat(data[0].lat);
            const lon = parseFloat(data[0].lon);
            GEO_CACHE.set(p, { lat, lon, t: Date.now(), source: 'nominatim' });
            return { lat, lon, source: 'nominatim', fromCache: false };
        }
    } catch (e) {
        console.warn('Nominatim geocode failed for', p, e.message);
    }

    // Fallback: free-text search (many IN pincodes resolve better via q= than postalcode=)
    if (EXTERNAL_ROUTING_ENABLED) {
        try {
            const wait2 = Math.max(0, nominatimNextAllowedAt - Date.now());
            if (wait2 > 0) await sleep(wait2);
            nominatimNextAllowedAt = Date.now() + 1100;
            const url2 = `https://nominatim.openstreetmap.org/search?countrycodes=in&format=json&limit=1&q=${encodeURIComponent(`${p}, India`)}`;
            const controller = new AbortController();
            const tid = setTimeout(() => controller.abort(), 10000);
            const res2 = await fetch(url2, {
                headers: {
                    Accept: 'application/json',
                    'User-Agent':
                        process.env.NOMINATIM_USER_AGENT ||
                        'GreenRoute/1.0 (https://github.com/greenroute; carbon estimate demo)'
                },
                signal: controller.signal
            });
            clearTimeout(tid);
            if (res2.ok) {
                const data2 = await res2.json();
                if (data2 && data2[0]) {
                    const lat = parseFloat(data2[0].lat);
                    const lon = parseFloat(data2[0].lon);
                    GEO_CACHE.set(p, { lat, lon, t: Date.now(), source: 'nominatim_q' });
                    return { lat, lon, source: 'nominatim_q', fromCache: false };
                }
            }
        } catch (e) {
            console.warn('Nominatim q= fallback failed for', p, e.message);
        }
    }

    const fb = pincodeToApproxLatLon(p);
    if (!fb) return null;
    GEO_CACHE.set(p, { lat: fb.lat, lon: fb.lon, t: Date.now(), source: 'hash_fallback' });
    return { lat: fb.lat, lon: fb.lon, source: 'hash_fallback', fromCache: false };
};

/**
 * OSRM public demo: driving distance (km) — comparable to car routing in Maps (not identical).
 */
const osrmDrivingDistanceKm = async (a, b) => {
    if (!a || !b) return null;
    const url = `https://router.project-osrm.org/route/v1/driving/${a.lon},${a.lat};${b.lon},${b.lat}?overview=false`;
    if (!EXTERNAL_ROUTING_ENABLED) {
        return haversineKm(a, b) * 1.35;
    }
    try {
        const controller = new AbortController();
        const tid = setTimeout(() => controller.abort(), 15000);
        const res = await fetch(url, { signal: controller.signal });
        clearTimeout(tid);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const j = await res.json();
        if (j.routes && j.routes[0] && typeof j.routes[0].distance === 'number') {
            return j.routes[0].distance / 1000;
        }
    } catch (e) {
        console.warn('OSRM route failed', e.message);
    }
    return haversineKm(a, b) * 1.35;
};

/**
 * Hash-based fallback when external APIs disabled (same as old behaviour).
 */
const estimateSmartRouteKmSyncHash = ({ buyerPincode, artisanPincodes, itemsCount, deliveryAddress, routeGroupSize }) => {
    const buyer = pincodeToApproxLatLon(buyerPincode);
    const uniquePins = [...new Set((artisanPincodes || []).map(normalizeIndianPincode).filter(Boolean))];
    const artisanCoords = uniquePins.map(pincodeToApproxLatLon).filter(Boolean);
    if (!buyer || artisanCoords.length === 0) return null;

    const distToBuyer = (c) => haversineKm(c, buyer);
    const legs = artisanCoords.map(distToBuyer);
    const meanLegKm = legs.reduce((x, y) => x + y, 0) / legs.length;

    const ordered = orderStopsNearestNeighbor(buyer, [...artisanCoords]);
    let nnTourKm = distToBuyer(ordered[0]);
    for (let i = 0; i < ordered.length - 1; i++) {
        nnTourKm += haversineKm(ordered[i], ordered[i + 1]);
    }
    nnTourKm += distToBuyer(ordered[ordered.length - 1]);

    const nStops = artisanCoords.length;
    const addressBoost = 1 + Math.min(0.06, String(deliveryAddress || '').trim().length / 600);
    const handlingKm = (itemsCount || 1) * 0.15;
    const optimizedRouteKm = Math.max(4, meanLegKm * addressBoost + handlingKm);

    return {
        distanceModel: 'PINCODE_SMART_ROUTE',
        optimizedRouteKm: Number(optimizedRouteKm.toFixed(2)),
        meanLegKm: Number(meanLegKm.toFixed(2)),
        nnTourKm: Number(nnTourKm.toFixed(2)),
        uniqueArtisanStops: nStops,
        roadSource: 'haversine_hash',
        geocodingNote: 'External geocoding disabled; using demo hash coordinates.'
    };
};

/**
 * Road-network distance (OSRM) + real-ish pincode geocoding (Nominatim).
 */
const estimateSmartRouteKmAsync = async ({
    buyerPincode,
    artisanPincodes,
    itemsCount,
    deliveryAddress,
    routeGroupSize
}) => {
    const uniquePins = [...new Set((artisanPincodes || []).map(normalizeIndianPincode).filter(Boolean))];
    if (uniquePins.length === 0) return null;

    if (!EXTERNAL_ROUTING_ENABLED) {
        return estimateSmartRouteKmSyncHash({
            buyerPincode,
            artisanPincodes,
            itemsCount,
            deliveryAddress,
            routeGroupSize
        });
    }

    const pinList = [...new Set([normalizeIndianPincode(buyerPincode), ...uniquePins].filter(Boolean))];
    const geo = new Map();
    for (const pin of pinList) {
        geo.set(pin, await geocodeIndianPincode(pin));
    }

    const buyerCoord = geo.get(normalizeIndianPincode(buyerPincode));
    if (!buyerCoord) return null;

    const artisanCoords = uniquePins.map((pin) => geo.get(pin)).filter(Boolean);
    if (artisanCoords.length === 0) return null;

    const drivingLegs = await Promise.all(
        artisanCoords.map((ac) =>
            osrmDrivingDistanceKm(
                { lat: ac.lat, lon: ac.lon },
                { lat: buyerCoord.lat, lon: buyerCoord.lon }
            )
        )
    );
    const validLegs = drivingLegs.filter((k) => k != null && Number.isFinite(k));
    if (validLegs.length === 0) return null;

    const meanDrivingKm = validLegs.reduce((x, y) => x + y, 0) / validLegs.length;

    const nStops = artisanCoords.length;
    const addressBoost = 1 + Math.min(0.06, String(deliveryAddress || '').trim().length / 600);
    const handlingKm = (itemsCount || 1) * 0.15;
    const optimizedRouteKm = Math.max(4, meanDrivingKm * addressBoost + handlingKm);

    const anyHash = [buyerCoord, ...artisanCoords].some((c) => c.source === 'hash_fallback');

    return {
        distanceModel: 'PINCODE_SMART_ROUTE',
        optimizedRouteKm: Number(optimizedRouteKm.toFixed(2)),
        meanLegKm: Number(meanDrivingKm.toFixed(2)),
        nnTourKm: Number(meanDrivingKm.toFixed(2)),
        uniqueArtisanStops: nStops,
        roadSource: 'osrm_driving',
        geocodingNote: anyHash
            ? 'Some pincodes fell back to demo coordinates; check seller/buyer pincodes in profile.'
            : 'Geocoding via OpenStreetMap Nominatim; driving distance via OSRM public router (approx. road km).'
    };
};

const estimateDistanceKm = (itemsCount, pincode, deliveryAddress = '') => {
    const pincodeSignal = String(pincode || '').replace(/\D/g, '').slice(-2);
    const pincodeFactor = pincodeSignal ? Number(pincodeSignal) % 7 : 3;
    const addressLength = String(deliveryAddress || '').trim().length;
    const addressFactor = Math.min(8, Math.floor(addressLength / 25));
    return 8 + (itemsCount * 1.5) + pincodeFactor + addressFactor;
};

const computeCarbonMetrics = async ({
    itemsCount,
    pincode,
    vehicleType,
    routeGroupSize,
    deliveryAddress,
    artisanPincodes,
    sellerRouting
}) => {
    const smart = await estimateSmartRouteKmAsync({
        buyerPincode: pincode,
        artisanPincodes,
        itemsCount,
        deliveryAddress,
        routeGroupSize
    });
    const estimatedDistanceKm = smart ? smart.optimizedRouteKm : estimateDistanceKm(itemsCount, pincode, deliveryAddress);
    const baselineEmissionKg = estimatedDistanceKm * ROUTE_EMISSIONS.DIESEL_KG_PER_KM;
    const vehicleMultiplier = vehicleType === 'BIKE_PETROL' ? 1.4 : vehicleType === 'VAN' ? 1.2 : 1;
    const optimizedGreenEmissionKg = (estimatedDistanceKm * ROUTE_EMISSIONS.GREEN_KG_PER_KM * vehicleMultiplier) / routeGroupSize;
    const carbonSavedValue = Math.max(0, baselineEmissionKg - optimizedGreenEmissionKg);
    const treesEquivalent = carbonSavedValue / 21.7;

    return {
        estimatedDistanceKm: Number(estimatedDistanceKm.toFixed(2)),
        baselineEmissionKg: Number(baselineEmissionKg.toFixed(2)),
        optimizedGreenEmissionKg: Number(optimizedGreenEmissionKg.toFixed(2)),
        carbonSavedKg: Number(carbonSavedValue.toFixed(2)),
        treesEquivalent: Number(treesEquivalent.toFixed(2)),
        routeGroupSize,
        distanceModel: smart ? smart.distanceModel : 'HEURISTIC_FALLBACK',
        routeOptimization: smart
            ? {
                  meanLegKm: smart.meanLegKm,
                  nnTourKm: smart.nnTourKm,
                  uniqueArtisanStops: smart.uniqueArtisanStops,
                  roadSource: smart.roadSource,
                  geocodingNote: smart.geocodingNote,
                  note: 'Driving distance (OSRM) between Nominatim geocoded pincodes, with consolidation factor. Not identical to Google but same class of estimate.'
              }
            : {
                  note: 'Seller pincode missing on artisan profile, or routing unavailable — using a short internal heuristic. Add each seller’s 6-digit pincode under Profile for road-based km.'
              },
        ...(sellerRouting
            ? {
                  routing: {
                      productIdsQueried: sellerRouting.productIdsQueried,
                      sellerPincodesUsed: sellerRouting.artisanPincodes,
                      lineItems: sellerRouting.lineItems,
                      missingPincode: (sellerRouting.lineItems || []).some((x) => !x.pincodeSaved)
                  }
              }
            : {})
    };
};

/** Accepts cart/order line items; extracts numeric product ids (handles string ids and alternate keys). */
const collectProductIdsFromLineItems = (items) => {
    if (!Array.isArray(items)) return [];
    const out = [];
    for (const it of items) {
        const raw = it?.product_id ?? it?.productId ?? it?.id;
        if (raw == null || raw === '') continue;
        const n =
            typeof raw === 'number' && Number.isFinite(raw)
                ? Math.floor(raw)
                : parseInt(String(raw).trim(), 10);
        if (Number.isFinite(n) && n > 0) out.push(n);
    }
    return [...new Set(out)];
};

/**
 * Resolves seller pincodes for products. Uses LEFT JOIN so we can report missing profiles/pincodes.
 */
const fetchSellerRoutingByProductIds = async (productIds) => {
    const unique = [...new Set((productIds || []).filter((id) => Number.isFinite(id) && id > 0))];
    if (unique.length === 0) {
        return { artisanPincodes: [], lineItems: [], productIdsQueried: [] };
    }
    const ph = unique.map(() => '?').join(',');
    const [rows] = await promisePool.query(
        `SELECT p.id AS product_id,
                p.artisan_id,
                TRIM(COALESCE(ap.pincode, '')) AS pincode_raw,
                (ap.user_id IS NOT NULL) AS has_artisan_profile
         FROM products p
         LEFT JOIN artisan_profiles ap ON ap.user_id = p.artisan_id
         WHERE p.id IN (${ph})`,
        unique
    );

    const lineItems = (rows || []).map((r) => {
        const pin = normalizeIndianPincode(r.pincode_raw);
        return {
            productId: r.product_id,
            artisanId: r.artisan_id,
            pincode: pin,
            hasArtisanProfile: Boolean(r.has_artisan_profile),
            pincodeSaved: Boolean(pin)
        };
    });

    const artisanPincodes = [...new Set(lineItems.map((x) => x.pincode).filter(Boolean))];

    return {
        artisanPincodes,
        lineItems,
        productIdsQueried: unique
    };
};

const fetchArtisanPincodesForProductIds = async (productIds) => {
    const { artisanPincodes } = await fetchSellerRoutingByProductIds(productIds);
    return artisanPincodes;
};

// Test connection
(async () => {
    let conn;
    try {
        conn = await promisePool.getConnection();
        console.log('✅ MySQL Connected');
        try {
            await promisePool.query('ALTER TABLE users ADD COLUMN reset_token VARCHAR(255) NULL');
        } catch (e) {
            if (!String(e.message).includes('Duplicate column name')) throw e;
        }
        try {
            await promisePool.query('ALTER TABLE users ADD COLUMN reset_token_expires DATETIME NULL');
        } catch (e) {
            if (!String(e.message).includes('Duplicate column name')) throw e;
        }
        try {
            await promisePool.query('ALTER TABLE orders MODIFY status VARCHAR(20) NOT NULL DEFAULT "PENDING"');
        } catch (e) {
            console.warn('⚠️ Could not migrate order status column automatically:', e.message);
        }
        try {
            await promisePool.query('ALTER TABLE orders ADD COLUMN baseline_emission_kg DECIMAL(10,2) NULL');
        } catch (e) {
            if (!String(e.message).includes('Duplicate column name')) throw e;
        }
        try {
            await promisePool.query('ALTER TABLE orders ADD COLUMN green_emission_kg DECIMAL(10,2) NULL');
        } catch (e) {
            if (!String(e.message).includes('Duplicate column name')) throw e;
        }
        try {
            await promisePool.query('ALTER TABLE orders ADD COLUMN route_group_size INT NOT NULL DEFAULT 1');
        } catch (e) {
            if (!String(e.message).includes('Duplicate column name')) throw e;
        }
        try {
            await promisePool.query('ALTER TABLE artisan_profiles ADD COLUMN pincode VARCHAR(10) NULL');
        } catch (e) {
            if (!String(e.message).includes('Duplicate column name')) throw e;
        }
        try {
            await promisePool.query(
                'ALTER TABLE orders ADD COLUMN payment_method VARCHAR(20) NOT NULL DEFAULT "COD"'
            );
        } catch (e) {
            if (!String(e.message).includes('Duplicate column name')) throw e;
        }
        console.log(`📧 Email configured: ${EMAIL_ENABLED ? 'YES' : 'NO'}`);
        console.log(`🖼️ Cloudinary configured: ${CLOUDINARY_ENABLED ? 'YES' : 'NO'}`);
    } catch (err) {
        console.error('❌ Startup DB Error:', err.message);
    } finally {
        if (conn) conn.release();
    }
})();

// ============ AUTH MIDDLEWARE ============
const authMiddleware = async (req, res, next) => {
    try {
        const token = req.headers.authorization?.split(' ')[1];
        if (!token) return res.status(401).json({ success: false, message: 'No token' });
        let decoded;
        try {
            decoded = jwt.verify(token, JWT_SECRET);
        } catch (err) {
            // Backward compatibility for old tokens issued with the legacy fallback secret.
            decoded = jwt.verify(token, 'secret123');
        }
        req.user = decoded;
        next();
    } catch (error) {
        res.status(401).json({ success: false, message: 'Invalid token' });
    }
};

// ============ AUTH ROUTES ============
app.post('/api/auth/register', async (req, res) => {
    try {
        const { name, email, phone, password, role, craft_type, village, bio, pincode } = req.body;
        const normalizedEmail = String(email || '').trim().toLowerCase();

        if (!name || !normalizedEmail || !password) {
            return res.status(400).json({ success: false, message: 'Name, email and password are required' });
        }
        if (password.length < 6) {
            return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long' });
        }
        if (role === 'ARTISAN' && (!craft_type || !village || !bio)) {
            return res.status(400).json({ success: false, message: 'Craft type, village and bio are required for artisans' });
        }
        const artisanPin = role === 'ARTISAN' ? normalizeIndianPincode(pincode) : null;
        if (role === 'ARTISAN' && !artisanPin) {
            return res.status(400).json({ success: false, message: 'Valid 6-digit Indian pincode is required for artisan accounts (route & carbon estimates).' });
        }
        
        const [existing] = await promisePool.query('SELECT id FROM users WHERE email = ?', [normalizedEmail]);
        if (existing.length > 0) {
            return res.status(400).json({ success: false, message: 'User already exists' });
        }
        
        const hashedPassword = await bcrypt.hash(password, 10);
        const [result] = await promisePool.query(
            'INSERT INTO users (name, email, phone, password, role) VALUES (?, ?, ?, ?, ?)',
            [name.trim(), normalizedEmail, phone || null, hashedPassword, role || 'BUYER']
        );
        
        // If artisan, create artisan profile
        if (role === 'ARTISAN') {
            await promisePool.query(
                'INSERT INTO artisan_profiles (user_id, craft_type, village, bio, pincode) VALUES (?, ?, ?, ?, ?)',
                [result.insertId, craft_type.trim(), village.trim(), bio.trim(), artisanPin]
            );
        }
        
        const token = jwt.sign({ id: result.insertId, email: normalizedEmail, role: role || 'BUYER', name: name.trim() }, JWT_SECRET, { expiresIn: JWT_EXPIRE });
        res.status(201).json({ success: true, message: 'Registered successfully', token, user: { id: result.insertId, name: name.trim(), email: normalizedEmail, role: role || 'BUYER' } });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        const normalizedEmail = String(email || '').trim().toLowerCase();
        if (!normalizedEmail || !password) {
            return res.status(400).json({ success: false, message: 'Email and password are required' });
        }

        const [users] = await promisePool.query('SELECT * FROM users WHERE email = ?', [normalizedEmail]);
        if (users.length === 0) return res.status(401).json({ success: false, message: 'Invalid credentials' });
        const user = users[0];
        const isValid = await bcrypt.compare(password, user.password);
        if (!isValid) return res.status(401).json({ success: false, message: 'Invalid credentials' });
        
        // Get artisan profile if exists
        let artisanProfile = null;
        if (user.role === 'ARTISAN') {
            const [profile] = await promisePool.query('SELECT * FROM artisan_profiles WHERE user_id = ?', [user.id]);
            artisanProfile = profile[0];
        }
        
        const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: JWT_EXPIRE });
        res.json({ success: true, token, user: { id: user.id, name: user.name, email: user.email, role: user.role, artisanProfile } });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.post('/api/auth/forgot-password', async (req, res) => {
    try {
        const normalizedEmail = String(req.body.email || '').trim().toLowerCase();
        if (!normalizedEmail) {
            return res.status(400).json({ success: false, message: 'Email is required' });
        }

        const [users] = await promisePool.query('SELECT id, name, email FROM users WHERE email = ?', [normalizedEmail]);
        // Keep response generic to avoid exposing whether email exists.
        if (users.length === 0) {
            return res.json({ success: true, message: 'If this email exists, a reset link has been sent.' });
        }

        const user = users[0];
        const token = crypto.randomBytes(32).toString('hex');
        const expiresAt = new Date(Date.now() + 30 * 60 * 1000);
        await promisePool.query(
            'UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE id = ?',
            [token, expiresAt, user.id]
        );

        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
        const resetLink = `${frontendUrl}/reset-password?token=${token}`;
        const emailResult = await sendEmailWithFallback({
            from: process.env.EMAIL_USER,
            to: user.email,
            subject: 'Reset your GreenRoute password',
            html: `<p>Hello ${user.name},</p><p>Click below to reset your password (valid for 30 minutes):</p><p><a href="${resetLink}">${resetLink}</a></p>`
        });

        return res.json({ success: true, message: `Password reset flow completed. ${emailResult.message}` });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
});

app.post('/api/auth/reset-password', async (req, res) => {
    try {
        const { token, password } = req.body;
        if (!token || !password) {
            return res.status(400).json({ success: false, message: 'Token and password are required' });
        }
        if (password.length < 6) {
            return res.status(400).json({ success: false, message: 'Password must be at least 6 characters long' });
        }

        const [users] = await promisePool.query(
            'SELECT id FROM users WHERE reset_token = ? AND reset_token_expires > NOW()',
            [token]
        );
        if (users.length === 0) {
            return res.status(400).json({ success: false, message: 'Reset token is invalid or expired' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);
        await promisePool.query(
            'UPDATE users SET password = ?, reset_token = NULL, reset_token_expires = NULL WHERE id = ?',
            [hashedPassword, users[0].id]
        );

        return res.json({ success: true, message: 'Password reset successful. Please login.' });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
});

app.get('/api/auth/me', authMiddleware, async (req, res) => {
    try {
        const [users] = await promisePool.query('SELECT id, name, email, phone, role FROM users WHERE id = ?', [req.user.id]);
        let artisanProfile = null;
        if (users[0]?.role === 'ARTISAN') {
            const [profile] = await promisePool.query('SELECT * FROM artisan_profiles WHERE user_id = ?', [req.user.id]);
            artisanProfile = profile[0];
        }
        res.json({ success: true, user: { ...users[0], artisanProfile } });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.put('/api/auth/profile', authMiddleware, async (req, res) => {
    try {
        const { name, phone, craft_type, village, bio, pincode } = req.body;
        
        await promisePool.query('UPDATE users SET name = ?, phone = ? WHERE id = ?', [name, phone, req.user.id]);
        
        if (req.user.role === 'ARTISAN') {
            const rawPin = pincode;
            if (rawPin !== undefined && rawPin !== null && String(rawPin).trim() !== '') {
                const p = normalizeIndianPincode(rawPin);
                if (!p) {
                    return res.status(400).json({ success: false, message: 'Pincode must be a valid 6-digit Indian pincode' });
                }
                await promisePool.query(
                    'UPDATE artisan_profiles SET craft_type = ?, village = ?, bio = ?, pincode = ? WHERE user_id = ?',
                    [craft_type, village, bio, p, req.user.id]
                );
            } else {
                await promisePool.query(
                    'UPDATE artisan_profiles SET craft_type = ?, village = ?, bio = ? WHERE user_id = ?',
                    [craft_type, village, bio, req.user.id]
                );
            }
        }
        
        res.json({ success: true, message: 'Profile updated successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ============ PRODUCT ROUTES ============
app.post('/api/uploads/product-image', authMiddleware, upload.single('image'), async (req, res) => {
    try {
        if (req.user.role !== 'ARTISAN') {
            return res.status(403).json({ success: false, message: 'Only artisans can upload product images' });
        }
        if (!req.file) {
            return res.status(400).json({ success: false, message: 'Image file is required' });
        }

        if (CLOUDINARY_ENABLED) {
            try {
                const base64Data = `data:${req.file.mimetype};base64,${req.file.buffer.toString('base64')}`;
                const result = await cloudinary.uploader.upload(base64Data, {
                    folder: 'greenroute/products',
                    resource_type: 'image'
                });
                return res.json({ success: true, imageUrl: result.secure_url, storage: 'cloudinary' });
            } catch (cloudErr) {
                // Fall through to local fallback if cloud upload fails
            }
        }

        const ext = path.extname(req.file.originalname || '').toLowerCase() || '.png';
        const allowedExts = ['.png', '.jpg', '.jpeg', '.gif', '.webp'];
        const safeExt = allowedExts.includes(ext) ? ext : '.png';
        const filename = `product_${Date.now()}_${Math.floor(Math.random() * 100000)}${safeExt}`;
        const savePath = path.join(LOCAL_UPLOAD_DIR, filename);
        fs.writeFileSync(savePath, req.file.buffer);
        return res.json({
            success: true,
            imageUrl: `${getBaseUrl(req)}/storage/uploads/products/${filename}`,
            storage: 'local'
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
});

// Get all products with artisan details
app.get('/api/products', async (req, res) => {
    try {
        const { category, search, craft_type, artisan_id, sort = 'newest' } = req.query;
        let query = `
            SELECT p.*, u.name as artisan_name, ap.craft_type as artisan_craft, ap.village as artisan_village, ap.bio as artisan_bio
            FROM products p 
            JOIN users u ON p.artisan_id = u.id 
            LEFT JOIN artisan_profiles ap ON u.id = ap.user_id
            WHERE p.is_active = true`;
        const values = [];
        
        if (category && category !== 'all') {
            query += ' AND p.category = ?';
            values.push(category);
        }
        if (search) {
            query += ' AND (p.name LIKE ? OR p.description LIKE ?)';
            values.push(`%${search}%`, `%${search}%`);
        }
        if (craft_type) {
            query += ' AND p.craft_type = ?';
            values.push(craft_type);
        }
        if (artisan_id) {
            query += ' AND p.artisan_id = ?';
            values.push(artisan_id);
        }
        
        if (sort === 'price_asc') query += ' ORDER BY p.price ASC';
        else if (sort === 'price_desc') query += ' ORDER BY p.price DESC';
        else query += ' ORDER BY p.created_at DESC';
        
        const [products] = await promisePool.query(query, values);
        res.json({ success: true, products });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Get single product
app.get('/api/products/:id(\\d+)', async (req, res) => {
    try {
        const [products] = await promisePool.query(
            `SELECT p.*, u.name as artisan_name, ap.craft_type, ap.village, ap.bio 
             FROM products p 
             JOIN users u ON p.artisan_id = u.id 
             LEFT JOIN artisan_profiles ap ON u.id = ap.user_id 
             WHERE p.id = ? AND p.is_active = true`,
            [req.params.id]
        );
        if (products.length === 0) return res.status(404).json({ success: false, message: 'Product not found' });
        res.json({ success: true, product: products[0] });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Get my products (artisan dashboard)
app.get('/api/products/my-products', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'ARTISAN') {
            return res.status(403).json({ success: false, message: 'Only artisans can access products' });
        }
        const [products] = await promisePool.query(
            'SELECT * FROM products WHERE artisan_id = ? ORDER BY created_at DESC',
            [req.user.id]
        );
        res.json({ success: true, products });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Create product
app.post('/api/products', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'ARTISAN') {
            return res.status(403).json({ success: false, message: 'Only artisans can add products' });
        }
        const { name, description, price, stock_quantity, category, craft_type, image_url } = req.body;
        
        if (!name || !price) {
            return res.status(400).json({ success: false, message: 'Name and price are required' });
        }
        
        const [result] = await promisePool.query(
            `INSERT INTO products (artisan_id, name, description, price, stock_quantity, category, craft_type, image_url, is_active) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
            [req.user.id, name, description || '', price, stock_quantity || 0, category || '', craft_type || '', image_url || null]
        );
        
        const [newProduct] = await promisePool.query('SELECT * FROM products WHERE id = ?', [result.insertId]);
        res.status(201).json({ success: true, product: newProduct[0], message: 'Product created successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Update product
app.put('/api/products/:id', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'ARTISAN') {
            return res.status(403).json({ success: false, message: 'Only artisans can update products' });
        }
        const { name, description, price, stock_quantity, category, craft_type, is_active } = req.body;
        
        await promisePool.query(
            `UPDATE products SET name = ?, description = ?, price = ?, stock_quantity = ?, category = ?, craft_type = ?, is_active = ? 
             WHERE id = ? AND artisan_id = ?`,
            [name, description, price, stock_quantity, category, craft_type, is_active !== undefined ? is_active : 1, req.params.id, req.user.id]
        );
        
        const [updatedProduct] = await promisePool.query('SELECT * FROM products WHERE id = ?', [req.params.id]);
        res.json({ success: true, product: updatedProduct[0], message: 'Product updated successfully' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Delete product
app.delete('/api/products/:id', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'ARTISAN') {
            return res.status(403).json({ success: false, message: 'Only artisans can delete products' });
        }
        const [result] = await promisePool.query('DELETE FROM products WHERE id = ? AND artisan_id = ?', [req.params.id, req.user.id]);
        if (result.affectedRows === 0) {
            return res.status(404).json({ success: false, message: 'Product not found' });
        }
        res.json({ success: true, message: 'Product removed permanently' });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// ============ ORDER ROUTES ============
app.post('/api/orders', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'BUYER') {
            return res.status(403).json({ success: false, message: 'Only buyers can place orders' });
        }
        const { items, delivery_address, pincode, vehicle_type, payment_method } = req.body;

        const [buyerCheck] = await promisePool.query('SELECT name, email FROM users WHERE id = ?', [req.user.id]);
        if (!buyerCheck[0]?.email) {
            return res.status(400).json({
                success: false,
                message: 'Your account needs an email address to receive order confirmations. Please update your profile.'
            });
        }

        const payMethod = String(payment_method || 'COD').toUpperCase() === 'ONLINE' ? 'ONLINE' : 'COD';

        if (!items || items.length === 0) {
            return res.status(400).json({ success: false, message: 'No items in order' });
        }

        let totalAmount = 0;
        const orderItems = [];
        
        for (const item of items) {
            const [product] = await promisePool.query('SELECT * FROM products WHERE id = ?', [item.product_id]);
            if (product.length === 0) {
                return res.status(400).json({ success: false, message: `Product ${item.product_id} not found` });
            }
            if (!product[0].is_active) {
                return res.status(400).json({ success: false, message: `${product[0].name} is not available` });
            }
            if (item.quantity <= 0) {
                return res.status(400).json({ success: false, message: 'Invalid item quantity' });
            }
            if ((product[0].stock_quantity || 0) < item.quantity) {
                return res.status(400).json({ success: false, message: `Only ${product[0].stock_quantity} unit(s) left for ${product[0].name}` });
            }
            const itemTotal = product[0].price * item.quantity;
            totalAmount += itemTotal;
            orderItems.push({
                ...product[0],
                quantity: item.quantity,
                unit_price: product[0].price
            });
        }
        
        const [samePincodeOrders] = await promisePool.query(
            `SELECT COUNT(*) as count FROM orders 
             WHERE pincode = ? AND status IN ('PENDING','CONFIRMED','DISPATCHED') 
             AND DATE(created_at) = CURRENT_DATE()`,
            [pincode]
        );
        const routeGroupSize = Math.max(1, Number(samePincodeOrders[0]?.count || 0) + 1);

        const productIdsForRoute = collectProductIdsFromLineItems(items);
        const sellerRouting = await fetchSellerRoutingByProductIds(productIdsForRoute);

        const metrics = await computeCarbonMetrics({
            itemsCount: orderItems.length,
            pincode,
            vehicleType: vehicle_type,
            routeGroupSize,
            deliveryAddress: delivery_address,
            artisanPincodes: sellerRouting.artisanPincodes,
            sellerRouting
        });
        const carbonSaved = metrics.carbonSavedKg.toFixed(2);
        const treesEquivalent = metrics.treesEquivalent.toFixed(2);
        
        const [result] = await promisePool.query(
            `INSERT INTO orders (
                buyer_id, total_amount, delivery_address, pincode, vehicle_type, payment_method, carbon_saved_kg,
                baseline_emission_kg, green_emission_kg, route_group_size, status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, "PENDING")`,
            [
                req.user.id,
                totalAmount,
                delivery_address,
                pincode,
                vehicle_type,
                payMethod,
                carbonSaved,
                metrics.baselineEmissionKg,
                metrics.optimizedGreenEmissionKg,
                routeGroupSize
            ]
        );
        
        for (const item of orderItems) {
            await promisePool.query(
                'INSERT INTO order_items (order_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
                [result.insertId, item.id, item.quantity, item.unit_price]
            );

            await promisePool.query(
                'UPDATE products SET stock_quantity = GREATEST(stock_quantity - ?, 0) WHERE id = ?',
                [item.quantity, item.id]
            );
        }
        
        const buyerName = buyerCheck[0].name;
        const buyerEmail = buyerCheck[0].email;
        const etaLabel =
            vehicle_type === 'BIKE_PETROL'
                ? '2–3 business days'
                : vehicle_type === 'VAN'
                  ? '3–5 business days'
                  : '4–6 business days';
        const payLine =
            payMethod === 'COD'
                ? `<p><strong>Payment:</strong> Cash on Delivery (COD). Please keep <strong>₹${Number(totalAmount).toFixed(2)}</strong> ready when your order arrives.</p>`
                : `<p><strong>Payment:</strong> Online (pending integration). Order reference #${result.insertId}.</p>`;
        const routeBlock =
            metrics.distanceModel === 'PINCODE_SMART_ROUTE' && metrics.routeOptimization
                ? `<p><strong>Route (pincode + OSM):</strong> ~${metrics.estimatedDistanceKm} km effective · ${metrics.routeOptimization.uniqueArtisanStops} seller origin(s) · mean driving leg ~${metrics.routeOptimization.meanLegKm} km (${metrics.routeOptimization.roadSource || 'osrm'}).</p><p style="font-size:12px;color:#555;">${escapeHtml(metrics.routeOptimization.geocodingNote || '')}</p>`
                : `<p><strong>Delivery distance (fallback):</strong> ~${metrics.estimatedDistanceKm} km. ${escapeHtml(metrics.routeOptimization?.note || 'Add each seller’s pincode under Artisan Profile for road-network distance.')}</p>`;

        const emailHtml = `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
                <div style="background-color: #2D5016; padding: 20px; text-align: center; color: white;">
                    <h1>🌿 Order Confirmed!</h1>
                </div>
                <div style="padding: 20px; background-color: white;">
                    <h2>Thank you for your order, ${escapeHtml(buyerName)}!</h2>
                    <p>Your order <strong>#${result.insertId}</strong> has been confirmed.</p>
                    
                    <h3>Order Details</h3>
                    ${orderItems.map((item) => `<p>• ${item.quantity}× ${escapeHtml(item.name)} — ₹${(Number(item.unit_price) * item.quantity).toFixed(2)}</p>`).join('')}
                    <p><strong>Total: ₹${Number(totalAmount).toFixed(2)}</strong></p>
                    ${payLine}
                    
                    <div style="background-color: #e8f5e9; padding: 15px; border-radius: 8px; margin: 20px 0;">
                        <h3 style="color: #2D5016;">🌍 Environmental Impact</h3>
                        <p>You saved <strong>${carbonSaved} kg of CO₂</strong> with this order (vs. a diesel baseline for this distance).</p>
                        <p>That is roughly equivalent to <strong>${treesEquivalent} trees</strong> 🌳 (illustrative).</p>
                        ${routeBlock}
                    </div>
                    
                    <h3>Delivery</h3>
                    <p><strong>Address:</strong> ${escapeHtml(delivery_address)}</p>
                    <p><strong>Pincode:</strong> ${escapeHtml(pincode)}</p>
                    <p><strong>Vehicle / service tier:</strong> ${escapeHtml(vehicle_type || 'EV')}</p>
                    <p><strong>Estimated delivery:</strong> ${etaLabel}</p>
                    
                    <p>Thank you for supporting sustainable artisans!</p>
                </div>
                <div style="text-align: center; padding: 20px; color: #666; font-size: 12px;">
                    <p>GreenRoute — Empowering Artisans, Greening the Last Mile</p>
                </div>
            </div>
        `;
        
        const emailResult = await sendEmailWithFallback({
            from: process.env.EMAIL_USER || 'noreply@greenroute.local',
            to: buyerEmail,
            subject: `🌿 Order Confirmed #${result.insertId} - GreenRoute`,
            html: emailHtml
        });
        
        res.status(201).json({ 
            success: true, 
            message: 'Order placed successfully!', 
            orderId: result.insertId, 
            carbonSaved,
            treesEquivalent,
            emailSent: emailResult.sent,
            emailMessage: emailResult.message,
            emailMode: emailResult.mode,
            routeGroupSize,
            estimatedDistanceKm: metrics.estimatedDistanceKm,
            distanceModel: metrics.distanceModel,
            routeOptimization: metrics.routeOptimization,
            routing: metrics.routing,
            paymentMethod: payMethod
        });
    } catch (error) {
        console.error('Order error:', error);
        res.status(500).json({ success: false, message: error.message });
    }
});

app.get('/api/orders/my-orders', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'BUYER') {
            return res.status(403).json({ success: false, message: 'Only buyers can access this route' });
        }
        const [orders] = await promisePool.query(
            `SELECT o.*, COUNT(oi.id) as total_items 
             FROM orders o 
             LEFT JOIN order_items oi ON o.id = oi.order_id 
             WHERE o.buyer_id = ? 
             GROUP BY o.id 
             ORDER BY o.created_at DESC`,
            [req.user.id]
        );
        res.json({ success: true, orders });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.get('/api/orders/artisan-orders', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'ARTISAN') {
            return res.status(403).json({ success: false, message: 'Only artisans can access this route' });
        }
        const [orders] = await promisePool.query(
            `SELECT o.*, oi.quantity, oi.unit_price, p.name as product_name, u.name as buyer_name
             FROM orders o
             JOIN order_items oi ON o.id = oi.order_id
             JOIN products p ON oi.product_id = p.id
             JOIN users u ON o.buyer_id = u.id
             WHERE p.artisan_id = ?
             ORDER BY o.created_at DESC`,
            [req.user.id]
        );
        res.json({ success: true, orders });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.put('/api/orders/:id/cancel', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'BUYER') {
            return res.status(403).json({ success: false, message: 'Only buyers can cancel orders' });
        }

        const orderId = Number(req.params.id);
        const [orders] = await promisePool.query('SELECT * FROM orders WHERE id = ? AND buyer_id = ?', [orderId, req.user.id]);
        if (orders.length === 0) {
            return res.status(404).json({ success: false, message: 'Order not found' });
        }

        const order = orders[0];
        if (!['PENDING', 'CONFIRMED'].includes(order.status)) {
            return res.status(400).json({ success: false, message: 'Only pending or confirmed orders can be cancelled' });
        }

        const [updateResult] = await promisePool.query('UPDATE orders SET status = "CANCELLED" WHERE id = ?', [orderId]);
        if (updateResult.affectedRows === 0) {
            return res.status(400).json({ success: false, message: 'Order could not be cancelled' });
        }
        const [items] = await promisePool.query('SELECT product_id, quantity FROM order_items WHERE order_id = ?', [orderId]);
        for (const item of items) {
            await promisePool.query('UPDATE products SET stock_quantity = stock_quantity + ? WHERE id = ?', [item.quantity, item.product_id]);
        }

        return res.json({ success: true, message: 'Order cancelled successfully' });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
});

app.put('/api/orders/:id/status', authMiddleware, async (req, res) => {
    try {
        if (req.user.role !== 'ARTISAN') {
            return res.status(403).json({ success: false, message: 'Only artisans can update order status' });
        }

        const orderId = Number(req.params.id);
        const { status } = req.body;
        const allowed = ['CONFIRMED', 'DISPATCHED', 'DELIVERED'];
        if (!allowed.includes(status)) {
            return res.status(400).json({ success: false, message: 'Invalid status' });
        }

        const [rows] = await promisePool.query(
            `SELECT o.id, o.status FROM orders o
             JOIN order_items oi ON o.id = oi.order_id
             JOIN products p ON oi.product_id = p.id
             WHERE o.id = ? AND p.artisan_id = ? LIMIT 1`,
            [orderId, req.user.id]
        );
        if (rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Order not found for this artisan' });
        }
        if (rows[0].status === 'CANCELLED') {
            return res.status(400).json({ success: false, message: 'Cancelled order cannot be updated' });
        }

        await promisePool.query('UPDATE orders SET status = ? WHERE id = ?', [status, orderId]);
        return res.json({ success: true, message: `Order marked as ${status}` });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
});

// ============ CARBON ROUTES ============
app.get('/api/carbon/summary', async (req, res) => {
    try {
        const [result] = await promisePool.query('SELECT SUM(carbon_saved_kg) as total_co2 FROM orders');
        const totalCo2 = result[0]?.total_co2 || 0;
        res.json({ 
            success: true, 
            totalCo2Saved: Math.round(totalCo2),
            treesEquivalent: Math.round(totalCo2 / 21.7)
        });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.post('/api/carbon/estimate', authMiddleware, async (req, res) => {
    try {
        const { items, pincode, vehicle_type, delivery_address } = req.body;
        if (!Array.isArray(items) || items.length === 0) {
            return res.status(400).json({ success: false, message: 'items array is required' });
        }
        if (!pincode) {
            return res.status(400).json({ success: false, message: 'pincode is required' });
        }

        const [samePincodeOrders] = await promisePool.query(
            `SELECT COUNT(*) as count FROM orders 
             WHERE pincode = ? AND status IN ('PENDING','CONFIRMED','DISPATCHED') 
             AND DATE(created_at) = CURRENT_DATE()`,
            [pincode]
        );
        const routeGroupSize = Math.max(1, Number(samePincodeOrders[0]?.count || 0) + 1);
        const productIds = collectProductIdsFromLineItems(items);
        const sellerRouting = await fetchSellerRoutingByProductIds(productIds);
        const metrics = await computeCarbonMetrics({
            itemsCount: items.length,
            pincode,
            vehicleType: vehicle_type || 'EV',
            routeGroupSize,
            deliveryAddress: delivery_address || '',
            artisanPincodes: sellerRouting.artisanPincodes,
            sellerRouting
        });

        return res.json({ success: true, ...metrics });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
});

// ============ ARTISAN ROUTES ============
app.get('/api/artisans', async (req, res) => {
    try {
        const [artisans] = await promisePool.query(
            `SELECT u.id, u.name, u.email, ap.craft_type, ap.village, ap.bio, ap.profile_image_url, ap.is_verified,
             (SELECT COUNT(*) FROM products WHERE artisan_id = u.id AND is_active = true) as product_count
             FROM users u 
             JOIN artisan_profiles ap ON u.id = ap.user_id 
             WHERE u.role = 'ARTISAN'`
        );
        res.json({ success: true, artisans });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

app.get('/api/artisans/:id', async (req, res) => {
    try {
        const [artisan] = await promisePool.query(
            `SELECT u.id, u.name, u.email, ap.craft_type, ap.village, ap.district, ap.state, ap.bio, ap.profile_image_url, ap.is_verified
             FROM users u 
             JOIN artisan_profiles ap ON u.id = ap.user_id 
             WHERE u.id = ? AND u.role = 'ARTISAN'`,
            [req.params.id]
        );
        if (artisan.length === 0) return res.status(404).json({ success: false, message: 'Artisan not found' });
        
        const [products] = await promisePool.query(
            'SELECT * FROM products WHERE artisan_id = ? AND is_active = true',
            [req.params.id]
        );
        
        res.json({ success: true, artisan: artisan[0], products });
    } catch (error) {
        res.status(500).json({ success: false, message: error.message });
    }
});

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'OK', message: 'GreenRoute API is running' });
});

app.get('/api/system/email-status', (req, res) => {
    res.json({
        success: true,
        emailConfigured: EMAIL_ENABLED,
        message: EMAIL_ENABLED ? 'Email service configured' : 'Set EMAIL_USER and EMAIL_PASS in backend .env'
    });
});

app.get('/api/system/cloudinary-status', (req, res) => {
    res.json({
        success: true,
        cloudinaryConfigured: CLOUDINARY_ENABLED,
        message: CLOUDINARY_ENABLED
            ? 'Cloudinary configured'
            : 'Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET in backend .env'
    });
});

app.get('/api/system/config-check', (req, res) => {
    const missing = [];
    if (!process.env.EMAIL_USER) missing.push('EMAIL_USER');
    if (!EMAIL_PASS) missing.push('EMAIL_PASS');
    if (!(process.env.CLOUDINARY_URL || process.env.CLOUDINARY_CLOUD_NAME)) missing.push('CLOUDINARY_URL or CLOUDINARY_CLOUD_NAME');
    if (!process.env.CLOUDINARY_URL && !process.env.CLOUDINARY_API_KEY) missing.push('CLOUDINARY_API_KEY');
    if (!process.env.CLOUDINARY_URL && !process.env.CLOUDINARY_API_SECRET) missing.push('CLOUDINARY_API_SECRET');

    res.json({
        success: true,
        emailConfigured: EMAIL_ENABLED,
        cloudinaryConfigured: CLOUDINARY_ENABLED,
        missing
    });
});

app.get('/api/system/email-outbox', (req, res) => {
    try {
        const content = fs.readFileSync(EMAIL_OUTBOX_FILE, 'utf8').trim();
        if (!content) return res.json({ success: true, count: 0, emails: [] });
        const emails = content
            .split('\n')
            .filter(Boolean)
            .slice(-20)
            .map((line) => JSON.parse(line));
        return res.json({ success: true, count: emails.length, emails });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
});

app.get('/api/system/cloudinary-verify', async (req, res) => {
    try {
        if (!CLOUDINARY_ENABLED) {
            return res.status(400).json({
                success: false,
                verified: false,
                message: 'Cloudinary credentials are not configured'
            });
        }

        const pingResult = await cloudinary.api.ping();
        return res.json({
            success: true,
            verified: true,
            message: 'Cloudinary credentials are valid',
            details: pingResult
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            verified: false,
            message: error.message || 'Cloudinary verification failed'
        });
    }
});

app.get('/api/system/email-verify', async (req, res) => {
    try {
        if (!EMAIL_ENABLED) {
            return res.status(400).json({
                success: false,
                verified: false,
                message: 'Email credentials are not configured'
            });
        }

        await transporter.verify();
        return res.json({
            success: true,
            verified: true,
            message: 'Email credentials are valid'
        });
    } catch (error) {
        return res.status(500).json({
            success: false,
            verified: false,
            message: error.message || 'Email verification failed'
        });
    }
});

const PORT = process.env.PORT || 5001;
app.listen(PORT, () => {
    console.log(`\n🌿 GreenRoute Server Running on port ${PORT}`);
    console.log(`📍 http://localhost:${PORT}`);
});