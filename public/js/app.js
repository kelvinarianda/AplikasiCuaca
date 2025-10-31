console.log("Client side javascript file diproses")

const weatherForm = document.querySelector('form')
const searchInput = document.querySelector('#input-lokasi')
const pesanSatu = document.querySelector('#pesan-1')
const pesanDua = document.querySelector('#pesan-2')

weatherForm.addEventListener('submit', (e) => {
    e.preventDefault()
    
    const location = searchInput.value

    pesanSatu.textContent = 'Sedang mencari lokasi...'
    pesanDua.textContent = ''

    fetch('/infoCuaca?address=' + location)
        .then((response) => {
            return response.json()
        })
        .then((data) => {
            if (data.error) {
                pesanSatu.textContent = data.error
            } else {
                pesanSatu.textContent = data.lokasi
                pesanDua.textContent = data.prediksiCuaca
            }
        })
        .catch((error) => {
            pesanSatu.textContent = 'Terjadi error: ' + error
        })
})