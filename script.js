window.onload = function() {
    prosesMetodeSecant();
};

// =========================================================================
// 1. FUNGSI UTAMA: MESIN KOMPUTASI METODE SECANT
// =========================================================================
async function prosesMetodeSecant() {
    // Kunci tombol download di awal proses pengerjaan animasi
    document.getElementById("btn-download").setAttribute("disabled", "true");

    // RECORD TIME: Catat waktu awal komputasi mikrodetik
    let start = performance.now();

    // Mengambil nilai input dari elemen DOM HTML
    const formula = document.getElementById('input-fx').value;
    let x0 = parseFloat(document.getElementById('input-x0').value);
    let x1 = parseFloat(document.getElementById('input-x1').value);
    const tol = parseFloat(document.getElementById('input-error').value);
    const maxIter = parseInt(document.getElementById('input-max-iter').value);
    const tbody = document.getElementById('table-body');
    const progressFill = document.getElementById('progress-fill');
    
    tbody.innerHTML = ''; // Reset baris data tabel
    progressFill.style.width = "0%"; // Reset progress bar

    // Mengompilasi string teks menjadi fungsi matematika via Math.js
    let f;
    try {
        const parser = math.compile(formula);
        f = function(x) { return parser.evaluate({x: x}); };
        f(x0); // Test eksekusi awal untuk memvalidasi rumus matematika
    } catch (error) {
        alert("Format fungsi matematika f(x) tidak valid! Periksa kembali penulisan sintaks Anda.");
        return;
    }

    let dataIterasi = [];
    let iterasi = 1;
    let x_baru = 0;
    let errorAbs = 100;
    let konvergen = false;

    // Loop Inti Iterasi Metode Secant
    while (errorAbs > tol && iterasi <= maxIter) {
        let fx0 = f(x0);
        let fx1 = f(x1);

        // Pengaman: Cegah pembagian dengan angka nol yang merusak kalkulasi komputer
        if (Math.abs(fx1 - fx0) < 1e-15) {
            break;
        }

        // Rumus Iterasi Pencarian Akar Secant
        x_baru = x1 - (fx1 * (x1 - x0)) / (fx1 - fx0);
        errorAbs = Math.abs(x_baru - x1);

        // Rekam data iterasi saat ini ke dalam array penampung
        dataIterasi.push({
            n: iterasi,
            x0: x0.toFixed(6),
            x1: x1.toFixed(6),
            x_baru: x_baru.toFixed(6),
            fx_baru: f(x_baru).toFixed(6),
            err: errorAbs.toFixed(6)
        });

        // PROGRESS BAR UPDATE
        progressFill.style.width = (iterasi / maxIter * 100) + "%";

        if (errorAbs <= tol) { 
            konvergen = true; 
        }
        
        // Geser variabel untuk persiapan iterasi tahap berikutnya
        x0 = x1;
        x1 = x_baru;
        iterasi++;
    }

    // Mengunci Progress bar ke posisi penuh 100% setelah perhitungan beres
    progressFill.style.width = "100%";

    // Render data susunan baris ke dalam struktur tabel HTML
    dataIterasi.forEach((item) => {
        // HIGHLIGHT ITERASI TERAKHIR: Beri kelas active-row jika konvergen di baris akhir
        const isLastRow = (item.n === dataIterasi.length && konvergen);
        const rowClass = isLastRow ? 'active-row' : '';
        
        const row = `
            <tr class="${rowClass}">
                <td class="text-center bg-gray">${item.n}</td>
                <td>${item.x0}</td>
                <td>${item.x1}</td>
                <td class="bg-yellow-light">${item.x_baru}</td>
                <td>${item.fx_baru}</td>
                <td class="${warnaError(item.err)}">${item.err}</td>
            </tr>
        `;
        tbody.innerHTML += row;
    });

    // RECORD TIME: Hitung selisih durasi pengerjaan komputasi logika
    let end = performance.now();
    let duration = (end - start).toFixed(2);
    document.getElementById("stat-time").innerHTML = duration + " ms";

    // UPDATE DATA PANEL DASHBOARD HASIL v2
    document.getElementById("stat-root").innerHTML = x_baru.toFixed(6);
    document.getElementById("stat-iter").innerHTML = dataIterasi.length;
    document.getElementById("stat-error").innerHTML = errorAbs.toFixed(6);
    document.getElementById("stat-status").innerHTML = konvergen ? "✔" : "✖";

    // Kelola kotak text deskripsi kesimpulan akhir
    const kesimpulanBox = document.getElementById('kesimpulan-box');
    kesimpulanBox.classList.remove('hidden');
    if (konvergen) {
        kesimpulanBox.className = "kesimpulan bg-success";
        kesimpulanBox.innerHTML = `✓ SELESAI: Akar berhasil diisolasi pada titik x = ${x_baru.toFixed(6)} dalam kurun waktu ${duration} ms`;
    } else {
        kesimpulanBox.className = "kesimpulan bg-danger";
        kesimpulanBox.innerHTML = `✗ PERINGATAN: Batas iterasi maksimum terlampaui sebelum konvergen tercapai.`;
    }

    // AKTIFKAN TOMBOL DOWNLOAD EXCEL
    document.getElementById("btn-download").removeAttribute("disabled");

    // Jalankan sistem animasi grafik utama secara asinkronus (Step-by-Step)
    await animasiGrafik(f, dataIterasi);
    
    // Plot data grafik logaritma penurunan nilai error
    buatGrafikError(dataIterasi);
}

// =========================================================================
// 2. FUNGSI ANIMASI & GRAFIK UTAMA PLOTLY
// =========================================================================
async function animasiGrafik(f, data) {
    for (let i = 1; i <= data.length; i++) {
        buatGrafik(f, data.slice(0, i), parseFloat(data[i-1].x_baru));
        await new Promise(r => setTimeout(r, 700)); // Delay pemutaran bingkai animasi 700 milidetik
    }
}

function buatGrafik(f, dataIterasi, finalX) {
    if (dataIterasi.length === 0) return;

    // Menentukan batas sumbu X koordinat kartesius agar proporsional secara otomatis
    let semuaX = dataIterasi.flatMap(d => [parseFloat(d.x0), parseFloat(d.x1), parseFloat(d.x_baru)]);
    let minX = Math.min(...semuaX) - 1;
    let maxX = Math.max(...semuaX) + 1;
    
    if (maxX - minX < 2) { 
        minX -= 1; 
        maxX += 1; 
    }

    let xValues = [];
    let yValues = [];
    for (let x = minX; x <= maxX; x += (maxX - minX) / 200) {
        xValues.push(x);
        yValues.push(f(x));
    }

    // TRACE 1: Kurva utama persamaan f(x) (Garis hitam tebal)
    const traceKurva = {
        x: xValues, y: yValues,
        type: 'scatter', mode: 'lines', name: 'f(x)',
        line: { color: '#000000', width: 4 },
        hovertemplate: "<b>x</b>: %{x}<br><b>f(x)</b>: %{y}<extra></extra>" // TOOLTIP PLOT v2
    };

    // TRACE 2: Batas sumbu mendatar X = 0 (Garis bantu merah putus-putus)
    const traceSumbuX = {
        x: [minX, maxX], y: [0, 0],
        type: 'scatter', mode: 'lines', name: 'Sumbu X',
        line: { color: '#FF0000', width: 2, dash: 'dash' },
        hovertemplate: "Sumbu X<extra></extra>"
    };

    const dataPlot = [traceKurva, traceSumbuX];

    // TRACE 3: Tampilkan maksimal 3 pasang lintasan garis secant dalam satu frame animasi agar bersih
    const maxGarisDitampilkan = Math.min(dataIterasi.length, 3);
    const warnaGarisSecant = ['#A855F7', '#00FFFF', '#FF00FF']; // Warna neon kontras tinggi

    for (let i = 0; i < maxGarisDitampilkan; i++) {
        let d = dataIterasi[i];
        let x0_val = parseFloat(d.x0);
        let x1_val = parseFloat(d.x1);
        let xb_val = parseFloat(d.x_baru);

        dataPlot.push({
            x: [x0_val, x1_val, xb_val],
            y: [f(x0_val), f(x1_val), 0],
            type: 'scatter', mode: 'lines+markers',
            name: `Secant ke-${d.n}`,
            line: { color: warnaGarisSecant[i % 3], width: 2, dash: 'dot' },
            marker: { size: 8, symbol: 'circle' },
            hovertemplate: "<b>Garis Secant</b><br>x: %{x}<br>y: %{y}<extra></extra>"
        });
    }

    // TRACE 4: Titik koordinat penemu akar target (Kotak biru besar)
    dataPlot.push({
        x: [finalX], y: [f(finalX)],
        type: 'scatter', mode: 'markers', name: 'Akar Hasil',
        marker: { color: '#0000FF', size: 14, symbol: 'square', line: { color: '#000000', width: 2 } },
        hovertemplate: "<b>Akar Terdeteksi</b><br>x: %{x}<extra></extra>"
    });

    const layout = {
        margin: { t: 20, b: 40, l: 40, r: 20 },
        showlegend: true,
        legend: { x: 0, y: 1, borderwidth: 3, bordercolor: '#000000', bgcolor: '#FFFFFF' },
        xaxis: { gridcolor: '#000000', gridwidth: 1, zeroline: false },
        yaxis: { gridcolor: '#000000', gridwidth: 1, zeroline: false },
        plot_bgcolor: '#F3F4F6', paper_bgcolor: '#FFFFFF'
    };

    // AUTO ZOOM KE TITIK AKAR v2
    layout.xaxis.range = [finalX - 1, finalX + 1];
    layout.yaxis.range = [-5, 5];

    Plotly.newPlot('plot-area', dataPlot, layout, { displayModeBar: false });
}

// =========================================================================
// 3. FUNGSI GRAFIK HISTORIS PENURUNAN GALAT (ERROR LOG)
// =========================================================================
function buatGrafikError(data) {
    let trace = {
        x: data.map(i => i.n),
        y: data.map(i => parseFloat(i.err)),
        mode: "lines+markers",
        type: "scatter",
        name: "Galat",
        line: { color: '#FF0000', width: 4 },
        marker: { size: 8, symbol: 'square', color: '#000000' },
        hovertemplate: "<b>Iterasi</b>: %{x}<br><b>Error</b>: %{y}<extra></extra>"
    };

    const layoutError = {
        margin: { t: 40, b: 40, l: 50, r: 20 },
        xaxis: { title: { text: "Iterasi", font: { family: 'Courier New', weight: 'bold' } }, gridcolor: '#000000' },
        // Menggunakan skala logaritma agar grafik penurunan nilai error kecil terlihat jelas
        yaxis: { title: { text: "Error Absolute", font: { family: 'Courier New', weight: 'bold' } }, gridcolor: '#000000', type: 'log' }, 
        plot_bgcolor: '#F3F4F6',
        paper_bgcolor: '#FFFFFF'
    };

    Plotly.newPlot("error-chart", [trace], layoutError, { displayModeBar: false });
}

// =========================================================================
// 4. UTILITY FUNCTIONS (WARNA TABEL & EKSPOR DATA EXCEL)
// =========================================================================
function warnaError(err) {
    err = parseFloat(err);
    if (err > 1) return "err-red";
    if (err > 0.1) return "err-orange";
    if (err > 0.01) return "err-yellow";
    return "err-green";
}

function downloadExcel() {
    const formula = document.getElementById('input-fx').value;
    const tbody = document.getElementById('table-body');
    const rows = tbody.querySelectorAll('tr');
    
    if (rows.length === 0 || rows[0].querySelector('td').classList.contains('table-placeholder')) {
        alert("Tidak ditemukan data komputasi iterasi aktif yang dapat diekspor!");
        return;
    }

    // 1. Tambahkan instruksi "sep=," agar Excel memecah kolom berdasarkan tanda koma
    let csvContent = "sep=,\n"; 
    csvContent += `Laporan Komputasi Praktikum Metode Numerik - Metode Secant\n`;
    csvContent += `Persamaan f(x),=,"${formula}"\n\n`;
    csvContent += `Iterasi (n),x0,x1,x_baru,f(x_baru),Error Absolute\n`;

    // 2. Membaca baris tabel HTML satu per satu untuk dimasukkan ke string CSV
    rows.forEach(row => {
        const cols = row.querySelectorAll('td');
        if(cols.length >= 6) {
            let rowData = [];
            cols.forEach(col => {
                rowData.push(col.innerText.trim());
            });
            csvContent += rowData.join(',') + '\n';
        }
    });

    // 3. Generate link unduhan otomatis file .csv via Blob objek browser
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Laporan_Metode_Secant_FX.csv`);
    link.style.visibility = 'hidden';
    
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}