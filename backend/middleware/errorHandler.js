const errorHandler = (err, req, res, next) => {
    console.error('Error:', err.message);
    
    // MySQL errors
    if (err.code === 'ER_DUP_ENTRY') {
        return res.status(400).json({ 
            success: false, 
            message: 'Duplicate entry: This record already exists' 
        });
    }
    
    if (err.code === 'ER_NO_REFERENCED_ROW') {
        return res.status(400).json({ 
            success: false, 
            message: 'Invalid reference: Related record does not exist' 
        });
    }
    
    // Multer errors
    if (err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ 
            success: false, 
            message: 'File too large. Maximum size is 5MB' 
        });
    }
    
    if (err.message === 'Only image files are allowed') {
        return res.status(400).json({ 
            success: false, 
            message: err.message 
        });
    }
    
    // Default error
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal Server Error'
    });
};

module.exports = errorHandler;