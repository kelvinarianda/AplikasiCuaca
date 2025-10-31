const http = require('http')

const forecast = (latitude, longitude, callback) => {
    const url = `http://api.weatherstack.com/current?access_key=5c9fac14ea7087dcf85b0ed6133682df&query=${latitude},${longitude}&units=m`
    
    http.get(url, (response) => {
        let data = ''

        response.on('data', (chunk) => {
            data += chunk
        })

        response.on('end', () => {
            try {
                const parsedData = JSON.parse(data)
                
                if (parsedData.error) {
                    callback('Tidak dapat menemukan data cuaca untuk lokasi ini', undefined)
                } else {
                    const current = parsedData.current
                    callback(undefined, 
                        `Info Cuaca: ${current.weather_descriptions[0]}. 
Suhu: ${current.temperature}°C.
Kelembaban: ${current.humidity}%.
Tekanan: ${current.pressure} hPa.
Angin: ${current.wind_speed} km/jam.`
                    )
                }
            } catch (error) {
                callback('Error parsing data cuaca', undefined)
            }
        })

    }).on('error', (error) => {
        callback('Tidak dapat terkoneksi ke layanan cuaca', undefined)
    })
}

module.exports = forecast