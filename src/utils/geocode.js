const https = require('https')

const geocode = (address, callback) => {
    // Data static untuk testing
    const staticData = {
        'jakarta': { lat: -6.2088, lon: 106.8456, location: 'Jakarta, Indonesia' },
        'bandung': { lat: -6.9175, lon: 107.6191, location: 'Bandung, Indonesia' },
        'surabaya': { lat: -7.2575, lon: 112.7521, location: 'Surabaya, Indonesia' },
        'padang': { lat: -0.9492, lon: 100.3543, location: 'Padang, Indonesia' }
    }
    
    const lowerAddress = address.toLowerCase()
    
    if (staticData[lowerAddress]) {
        const data = staticData[lowerAddress]
        callback(undefined, {
            latitude: data.lat,
            longitude: data.lon,
            location: data.location
        })
    } else {
        callback('Lokasi tidak ditemukan. Coba: jakarta, bandung, surabaya, padang', undefined)
    }
}

module.exports = geocode