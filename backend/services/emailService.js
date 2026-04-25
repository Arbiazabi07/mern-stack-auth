const nodemailer = require('nodemailer');

class EmailService {
    constructor() {
        this.transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS
            }
        });
    }

    async sendOrderConfirmation(order, buyer, items) {
        const carbonSaved = order.carbon_saved_kg || 0;
        const treesEquivalent = (carbonSaved / 21.7).toFixed(2);

        const html = `
            <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #F8F7F2;">
                <h1 style="color: #2D5016;">Order Confirmed! 🌿</h1>
                <p>Dear ${buyer.name},</p>
                <p>Your order #${order.id} has been confirmed and is being processed.</p>
                
                <h3>Order Summary:</h3>
                ${items.map(item => `<p>• ${item.quantity}x ${item.product_name} - ₹${item.unit_price}</p>`).join('')}
                <p><strong>Total: ₹${order.total_amount}</strong></p>
                
                <div style="background-color: #E8F0DC; padding: 15px; border-radius: 8px; margin: 20px 0;">
                    <h3 style="color: #2D5016;">🌍 Environmental Impact</h3>
                    <p>You saved <strong>${carbonSaved} kg of CO2</strong> with this order!</p>
                    <p>That's equivalent to planting <strong>${treesEquivalent} trees</strong> 🌳</p>
                </div>
                
                <p>Thank you for supporting sustainable artisans!</p>
                <a href="${process.env.FRONTEND_URL}/orders/${order.id}" style="background-color: #2D5016; color: white; padding: 10px 20px; text-decoration: none; border-radius: 8px;">Track Order</a>
            </div>
        `;

        await this.transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: buyer.email,
            subject: `🌿 Your GreenRoute order #${order.id} is confirmed!`,
            html
        });
    }

    async sendPasswordResetEmail(email, resetToken) {
        const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
        
        const html = `
            <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
                <h1 style="color: #2D5016;">Reset Your Password</h1>
                <p>Click the link below to reset your password. This link expires in 1 hour.</p>
                <a href="${resetUrl}" style="background-color: #2D5016; color: white; padding: 10px 20px; text-decoration: none; border-radius: 8px;">Reset Password</a>
            </div>
        `;

        await this.transporter.sendMail({
            from: process.env.EMAIL_USER,
            to: email,
            subject: 'GreenRoute - Password Reset Request',
            html
        });
    }
}

module.exports = new EmailService();