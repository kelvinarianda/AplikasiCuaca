const path = require('path')
const express = require("express")
const hbs = require('hbs')
const geocode = require('./utils/geocode')
const forecast = require('./utils/prediksiCuaca')
const fetch = require('node-fetch')

// Load environment variables dari file .env
require('dotenv').config();

const app = express()

// ==================== KONFIGURASI ====================
const MEDIASTACK_API_KEY = process.env.MEDIASTACK_API_KEY || 'e902bccbb711e81b7848b21350c0d94b';
const PORT = process.env.PORT || 4000;

// Validasi API Key
if (!MEDIASTACK_API_KEY) {
    console.error('❌ ERROR: MEDIASTACK_API_KEY tidak ditemukan!');
    console.log('📝 Cara setup:');
    console.log('   1. Buat file .env di root project');
    console.log('   2. Tambah: MEDIASTACK_API_KEY="your_actual_key_here"');
    process.exit(1);
}

// Define paths for Express config
const direktoriPublic = path.join(__dirname, '../public')
const direktoriViews = path.join(__dirname, '../templates/views')
const direktoriPartials = path.join(__dirname, '../templates/partials')

// Setup handlebars engine and views location
app.set('view engine', 'hbs')
app.set('views', direktoriViews)
hbs.registerPartials(direktoriPartials)

// Setup static directory to serve
app.use(express.static(direktoriPublic))

// ==================== UTILITY FUNCTIONS ====================

// Mock data sebagai fallback
const getMockNews = () => {
    return [
        {
            title: "🌤️ Prakiraan Cuaca Hari Ini - Cerah Berawan",
            description: "Badan Meteorologi memprediksi cuaca cerah berawan di sebagian besar wilayah Indonesia dengan suhu 25-32°C. Waspada hujan lokal di area pegunungan.",
            source: "BMKG",
            url: "#",
            image: null,
            published_at: new Date().toISOString()
        },
        {
            title: "⚠️ Waspada Hujan Lebat Sore Ini",
            description: "Beberapa wilayah termasuk Jakarta, Bandung, dan Bogor berpotensi mengalami hujan lebat disertai petir pada sore hingga malam hari.",
            source: "Badan Meteorologi",
            url: "#", 
            image: null,
            published_at: new Date().toISOString()
        },
        {
            title: "📊 Update Iklim Global 2024",
            description: "Laporan terbaru menunjukkan peningkatan suhu global mempengaruhi pola cuaca di Indonesia. Perlu kewaspadaan ekstra terhadap cuaca ekstrem.",
            source: "Climate Watch",
            url: "#",
            image: null,
            published_at: new Date().toISOString()
        }
    ];
};

/**
 * Fungsi untuk mengambil berita dari MediaStack API
 */
const fetchNewsFromAPI = async (keywords = 'weather', limit = 5) => {
    try {
        // URL dengan keywords cuaca/weather
        const url = `http://api.mediastack.com/v1/news?access_key=${MEDIASTACK_API_KEY}&keywords=${encodeURIComponent(keywords)}&limit=${limit}&languages=en`;
        
        console.log('📡 Fetching REAL news from MediaStack API');
        const response = await fetch(url);
        const data = await response.json();
        
        console.log('📊 API Response - Got', data.data?.length || 0, 'news items');
        
        if (data.error) {
            console.log('❌ API Error:', data.error);
            throw new Error(data.error.message || 'Gagal mengambil berita');
        }
        
        // Jika dapat data real, return data real
        if (data.data && data.data.length > 0) {
            console.log('✅ Using REAL news data');
            return data.data;
        }
        
        // Jika tidak ada data, return mock data
        console.log('ℹ️ No real data, using mock news');
        return getMockNews().slice(0, limit);
        
    } catch (error) {
        console.error('💥 Error fetching news:', error.message);
        // Fallback ke mock data
        console.log('🔄 Using mock data as fallback');
        return getMockNews().slice(0, limit);
    }
};

// ==================== ROUTES ====================

// Halaman utama
app.get('', (req, res) => {
    res.render('index', {
        judul: 'Aplikasi Cek Cuaca',
        nama: 'Kelvin'
    })
})

// Halaman tentang
app.get('/tentang', (req, res) => {
    res.render('tentang', {
        judul: 'Tentang Saya',
        nama: 'Kelvin'
    })
})

// Halaman bantuan
app.get('/bantuan', (req, res) => {
    res.render('bantuan', {
        judul: 'Bantuan',
        nama: 'Kelvin',
        teksBantuan: 'Ini adalah teks bantuan. Silakan hubungi kami jika ada pertanyaan.'
    })
})

// Halaman infoCuaca (JSON API)
app.get('/infoCuaca', (req, res) => {
    if (!req.query.address) {
        return res.send({
            error: 'Kamu harus memasukan lokasi yang ingin dicari'
        })
    }

    console.log('Mencari lokasi:', req.query.address)

    geocode(req.query.address, (error, { latitude, longitude, location } = {}) => {
        if (error) {
            console.log('Error geocode:', error)
            return res.send({ error })
        }

        console.log('Koordinat ditemukan:', latitude, longitude, location)

        forecast(latitude, longitude, (error, dataPrediksi) => {
            if (error) {
                console.log('Error forecast:', error)
                return res.send({ error })
            }

            console.log('Data cuaca:', dataPrediksi)
            
            res.send({
                prediksiCuaca: dataPrediksi,
                lokasi: location,
                address: req.query.address
            })
        })
    })
})

// ==================== MEDIASTACK API ROUTES ====================

// API untuk mendapatkan berita cuaca - JSON ENDPOINT
app.get('/api/berita', async (req, res) => {
    try {
        const keywords = req.query.keywords || 'weather';
        const limit = parseInt(req.query.limit) || 5;
        
        const newsData = await fetchNewsFromAPI(keywords, limit);
        
        res.json({
            success: true,
            data: newsData,
            total: newsData.length,
            source: newsData.length > 0 && newsData[0].source !== 'BMKG' ? 'MediaStack API' : 'Mock Data',
            request: { keywords, limit }
        });
        
    } catch (error) {
        console.error('Error in /api/berita:', error);
        res.status(500).json({
            success: false,
            error: 'Terjadi kesalahan server',
            message: error.message
        });
    }
});

// Halaman berita dengan data real-time
app.get('/berita', async (req, res) => {
    try {
        const featuredNews = await fetchNewsFromAPI('weather', 6);
        
        res.render('berita', {
            title: 'Berita Cuaca Terkini',
            currentTime: new Date().toLocaleString('id-ID'),
            featuredNews: featuredNews,
            hasRealNews: featuredNews.length > 0,
            totalNews: featuredNews.length,
            newsSource: featuredNews.length > 0 && featuredNews[0].source !== 'BMKG' ? 'MediaStack API' : 'Demo Data'
        });
        
    } catch (error) {
        console.error('Error loading news page:', error);
        // Fallback data jika API error
        const mockNews = getMockNews();
        res.render('berita', {
            title: 'Berita Cuaca Terkini',
            currentTime: new Date().toLocaleString('id-ID'),
            featuredNews: mockNews,
            hasRealNews: true,
            totalNews: mockNews.length,
            newsSource: 'Demo Data'
        });
    }
})

// ==================== ERROR HANDLING ====================

// Error untuk halaman bantuan yang tidak ditemukan
app.get('/bantuan/*', (req, res) => {
    res.render('404', {
        judul: '404',
        nama: 'Kelvin',
        pesankesalahan: 'Artikel bantuan yang dicari tidak ditemukan.'
    })
})

// Error handler untuk semua route yang tidak ditemukan
app.get('*', (req, res) => {
    console.log('404 Hit:', req.originalUrl);
    res.render('404', {
        judul: '404',
        nama: 'Kelvin',
        pesankesalahan: 'Halaman tidak ditemukan.'
    })
})

// ==================== SERVER START ====================

app.listen(PORT, () => {
    console.log('='.repeat(60));
    console.log('🚀 Server berjalan pada port ' + PORT);
    console.log('📍 Akses aplikasi di: http://localhost:' + PORT);
    console.log('');
    console.log('📱 ROUTES YANG TERSEDIA:');
    console.log('├── http://localhost:' + PORT + '/ (Halaman Utama)');
    console.log('├── http://localhost:' + PORT + '/tentang');
    console.log('├── http://localhost:' + PORT + '/bantuan');
    console.log('├── http://localhost:' + PORT + '/berita');
    console.log('├── http://localhost:' + PORT + '/infoCuaca?address=jakarta');
    console.log('└── http://localhost:' + PORT + '/api/berita');
    console.log('');
    console.log('🔧 TEST API BERITA:');
    console.log('├── http://localhost:' + PORT + '/api/berita');
    console.log('├── http://localhost:' + PORT + '/api/berita?limit=3');
    console.log('├── http://localhost:' + PORT + '/api/berita?keywords=weather');
    console.log('└── http://localhost:' + PORT + '/api/berita?keywords=climate');
    console.log('');
    console.log('✅ MediaStack API Key: ' + (MEDIASTACK_API_KEY ? '✔️ Loaded' : '❌ Missing'));
    console.log('✅ Server Status: READY');
    console.log('='.repeat(60));
});