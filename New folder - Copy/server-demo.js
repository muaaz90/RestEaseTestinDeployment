var express = require('express');
var path = require('path');

var app = express();

// Serve static files (CSS, JS, images) from the current directory
app.use(express.static(path.join(__dirname)));

// Routes for all your HTML pages
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'index.html'));
});

app.get('/cross-login.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'cross-login.html'));
});

app.get('/cross-register.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'cross-register.html'));
});

app.get('/tenant-login.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'tenant-login.html'));
});

app.get('/landlord-login.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'landlord-login.html'));
});

app.get('/admin-login.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'admin-login.html'));
});

app.get('/tenant-register.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'tenant-register.html'));
});

app.get('/landlord-register.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'landlord-register.html'));
});

// Add routes for other pages you might have
app.get('/dashboard.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'dashboard.html'));
});

app.get('/owner-dashboard.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'owner-dashboard.html'));
});

app.get('/admin-dashboard.html', (req, res) => {
    res.sendFile(path.join(__dirname, 'admin-dashboard.html'));
});

// Catch-all route for any other HTML files
app.use((req, res) => {
    const filePath = path.join(__dirname, req.path);
    res.sendFile(filePath, (err) => {
        if (err) {
            res.status(404).send('Page not found');
        }
    });
});

var server = app.listen(8000, '192.0.0.1', () => {
    console.log('🚀 RentEase Server running successfully!');
    console.log('📍 Access via:');
    console.log('   Local: http://localhost:8000');
    console.log('   Network: http://192.168.x.x:8000 (replace with your local IP)');
    console.log('   Phone: http://[your-computer-ip]:8000');
});
