/**
 * ============================================================================
 * SKILLUP ACADEMY - MAIN APPLICATION SCRIPT (js/app.js)
 * Proyek UAS Pemrograman Web 1 (Tema No. 2: Pendaftaran Workshop & Pelatihan)
 * ============================================================================
 */

// 1. VARIABEL GLOBAL, TIPE DATA & ARRAY PENYIMPANAN
const STORAGE_KEY = 'skillup_peserta_data_v3';
let daftarWorkshop = []; // Menyimpan hasil fetch AJAX dari data/workshops.json
let daftarPeserta = [];  // Menyimpan data peserta & status tagihan

// Data awal (seed) agar tabel tidak kosong saat pertama kali dibuka
const dataDemoAwal = [
  {
    id: 'REG-202601',
    kodeTagihan: 'INV-202601',
    nama: 'Rifki Nur Fitrian',
    email: 'rifki@student.ac.id',
    telepon: '081298765432',
    workshopId: 'WS-101',
    workshopJudul: 'Full-Stack Web Engineering dengan Modern JavaScript',
    tanggal: '2027-01-16',
    kategori: 'Mahasiswa / Pelajar',
    metodeBayar: 'Transfer Virtual Account BCA',
    tujuanBayar: '882100129876',
    biaya: 350000,
    statusBayar: 'Lunas',
    catatan: 'Ingin memperdalam jQuery dan integrasi REST API.'
  },
  {
    id: 'REG-202602',
    kodeTagihan: 'INV-202602',
    nama: 'Budi Santoso',
    email: 'budi.santoso@techcorp.id',
    telepon: '085711223344',
    workshopId: 'WS-102',
    workshopJudul: 'Data Analytics & Business Intelligence dengan Python',
    tanggal: '2027-01-23',
    kategori: 'Umum / Profesional',
    metodeBayar: 'QRIS (All E-Wallet & Mobile Banking)',
    tujuanBayar: 'QRIS-ID1026098821405',
    biaya: 425000,
    statusBayar: 'Menunggu Pembayaran',
    catatan: 'Kebutuhan analisis laporan penjualan divisi.'
  }
];

// 2. FUNGSI UTILITAS FORMAT RUPIAH & GENERATOR PAYLOAD QRIS STANDAR EMVCO
function formatRupiah(angka) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0
  }).format(angka);
}

// Menghitung CRC16-CCITT sesuai spesifikasi standar QRIS Indonesia
function hitungCRC16(payload) {
  let crc = 0xFFFF;
  for (let i = 0; i < payload.length; i++) {
    crc ^= payload.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xFFFF;
      } else {
        crc = (crc << 1) & 0xFFFF;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function tagEMV(id, value) {
  const len = String(value.length).padStart(2, '0');
  return id + len + value;
}

// Membuat string QRIS dinamis beserta nominal tagihan & kode invoice
function buatPayloadQRIS(peserta) {
  const nominalStr = String(peserta.biaya);
  const merchantAccount =
    tagEMV('00', 'ID.CO.QRIS.WWW') +
    tagEMV('01', '9360091431026098821') +
    tagEMV('02', 'ID1026098821405') +
    tagEMV('03', 'UME');

  const additionalData =
    tagEMV('01', peserta.kodeTagihan) +
    tagEMV('07', 'A01');

  const rawPayload =
    tagEMV('00', '01') +
    tagEMV('01', '12') + // 12 = QRIS Dinamis
    tagEMV('26', merchantAccount) +
    tagEMV('52', '8299') + // MCC Layanan Pendidikan
    tagEMV('53', '360') +  // Mata uang IDR
    tagEMV('54', nominalStr) +
    tagEMV('58', 'ID') +
    tagEMV('59', 'SKILLUP ACADEMY') +
    tagEMV('60', 'SERANG') +
    tagEMV('61', '42183') +
    tagEMV('62', additionalData) +
    '6304';

  return rawPayload + hitungCRC16(rawPayload);
}

function buatUrlGambarQRIS(peserta) {
  const qrisString = buatPayloadQRIS(peserta);
  return 'https://api.qrserver.com/v1/create-qr-code/?size=240x240&ecc=M&margin=4&data=' + encodeURIComponent(qrisString);
}

function buatTujuanPembayaran(metode, kodeTagihan) {
  const angkaUnik = kodeTagihan.replace(/\D/g, '') || '202701';
  if (metode.includes('BCA')) {
    return '88210' + angkaUnik;
  }
  if (metode.includes('Mandiri')) {
    return '90010' + angkaUnik;
  }
  return 'QRIS-ID1026098821405';
}

// 3. PENGELOLAAN LOCALSTORAGE & ARRAY
function muatDataPeserta() {
  const tersimpan = localStorage.getItem(STORAGE_KEY);
  if (tersimpan) {
    daftarPeserta = JSON.parse(tersimpan);
  } else {
    daftarPeserta = [...dataDemoAwal];
    simpanDataPeserta();
  }
}

function simpanDataPeserta() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(daftarPeserta));
}

// 4. MENAMPILKAN & MENGARAHKAN KE PANEL TAGIHAN + GAMBAR QRIS
function tampilkanTagihanPeserta(peserta, scrollKeTagihan = true) {
  const $panel = $('#tagihanBox');
  const $badge = $('#invStatusBadge');
  const $btnBayar = $('#btnKonfirmasiBayar');
  const $qrisContainer = $('#qrisPaymentContainer');
  const $rekeningRow = $('#invRekeningRow');

  $('#invKodeTagihan').text(peserta.kodeTagihan);
  $('#invNama').text(peserta.nama);
  $('#invProgram').text(peserta.workshopJudul);
  $('#invMetode').text(peserta.metodeBayar);
  $('#invRekening').text(peserta.tujuanBayar);
  $('#invNominal').text(formatRupiah(peserta.biaya));
  $btnBayar.data('id', peserta.id);

  // Tampilkan gambar QRIS asli jika metode pembayaran QRIS dipilih
  if (peserta.metodeBayar.toUpperCase().includes('QRIS')) {
    $('#invQrisImage').attr('src', buatUrlGambarQRIS(peserta));
    $qrisContainer.removeClass('hidden');
    $rekeningRow.addClass('hidden');
  } else {
    $qrisContainer.addClass('hidden');
    $rekeningRow.removeClass('hidden');
  }

  if (peserta.statusBayar === 'Lunas') {
    $badge
      .removeClass('status-pending')
      .addClass('status-paid')
      .text('Lunas');
    $('#invCatatanBayar').text('Pembayaran tagihan telah terverifikasi. Kursi pelatihan Anda sudah aktif.');
    $btnBayar.prop('disabled', true).text('Pembayaran Lunas');
  } else {
    $badge
      .removeClass('status-paid')
      .addClass('status-pending')
      .text('Menunggu Pembayaran');
    $('#invCatatanBayar').text('Silakan selesaikan pembayaran sesuai nominal di atas, lalu klik tombol konfirmasi pembayaran untuk memverifikasi status kepesertaan.');
    $btnBayar.prop('disabled', false).text('Saya Sudah Membayar');
  }

  $panel.removeClass('hidden').fadeIn(250);

  if (scrollKeTagihan) {
    $('html, body').animate(
      {
        scrollTop: $panel.offset().top - 95
      },
      450
    );
  }
}

// Menandai tagihan peserta menjadi Lunas berdasarkan ID
function konfirmasiPembayaranById(pesertaId) {
  for (let i = 0; i < daftarPeserta.length; i++) {
    if (daftarPeserta[i].id === pesertaId) {
      daftarPeserta[i].statusBayar = 'Lunas';
      simpanDataPeserta();
      renderTabelPeserta($('#searchPeserta').val());

      const currentInvId = $('#btnKonfirmasiBayar').data('id');
      if (currentInvId === pesertaId) {
        tampilkanTagihanPeserta(daftarPeserta[i], false);
      }

      $('#formFeedback')
        .removeClass('hidden error')
        .addClass('success')
        .html(`✓ Pembayaran tagihan <strong>${daftarPeserta[i].kodeTagihan}</strong> atas nama <strong>${daftarPeserta[i].nama}</strong> telah diverifikasi <strong>Lunas</strong>.`)
        .fadeIn(200);
      break;
    }
  }
}

// 5. AJAX PENGAMBILAN DATA JSON EKSTERNAL (jQuery $.ajax)
function ambilDataWorkshopAJAX(tampilkanNotifManual = false) {
  const $statusAlert = $('#ajaxStatusAlert');

  $.ajax({
    url: 'data/workshops.json',
    method: 'GET',
    dataType: 'json',
    beforeSend: function () {
      if (tampilkanNotifManual) {
        $statusAlert
          .removeClass('hidden error success')
          .addClass('success')
          .text('Menghubungkan ke server katalog (data/workshops.json)...')
          .fadeIn(200);
      }
    },
    success: function (response) {
      if (response && Array.isArray(response.workshops)) {
        daftarWorkshop = response.workshops;
        renderKatalogWorkshop('Semua');
        isiDropdownWorkshop();

        if (tampilkanNotifManual) {
          $statusAlert
            .removeClass('hidden error')
            .addClass('success')
            .html(`✓ Berhasil memuat <strong>${daftarWorkshop.length} program pelatihan</strong> terbaru (${response.batch_info}).`)
            .fadeIn(250);
        }
      }
    },
    error: function (xhr, status, error) {
      $statusAlert
        .removeClass('hidden success')
        .addClass('error')
        .html(`⚠ Gagal memuat file JSON via AJAX (${status}). Pastikan website dijalankan melalui Local Server / Live Server / GitHub Pages.`)
        .fadeIn(250);
      console.error('AJAX Error:', error);
    }
  });
}

// 6. RENDER KATALOG WORKSHOP KE DOM (Menerapkan Perulangan & jQuery .append)
function renderKatalogWorkshop(filterKategori) {
  const $container = $('#workshopContainer');
  $container.empty();

  let jumlahTampil = 0;

  for (let i = 0; i < daftarWorkshop.length; i++) {
    const item = daftarWorkshop[i];

    if (filterKategori !== 'Semua' && item.kategori !== filterKategori) {
      continue;
    }

    jumlahTampil++;

    let silabusHtml = '';
    for (let j = 0; j < item.silabus.length; j++) {
      silabusHtml += `<li>${item.silabus[j]}</li>`;
    }

    const cardHtml = `
      <article class="workshop-card" data-id="${item.id}">
        <div class="card-thumb">
          <img src="${item.gambar}" alt="${item.judul}" loading="lazy" />
          <span class="card-category-tag">${item.kategori}</span>
          <span class="card-promo-badge">${item.promo}</span>
        </div>
        <div class="card-body">
          <div class="card-meta">
            <span>📅 ${item.jadwal}</span>
            <span>⏱ ${item.durasi}</span>
          </div>
          <h3 class="card-title">${item.judul}</h3>
          <p class="card-mentor">Mentor: <strong>${item.mentor}</strong></p>

          <button type="button" class="syllabus-toggle-btn" aria-expanded="false">
            <span>Lihat Rincian Materi / Silabus</span>
            <span class="chevron">▾</span>
          </button>
          <ul class="syllabus-list">
            ${silabusHtml}
          </ul>

          <div class="card-footer-price">
            <div class="price-box">
              <small>Biaya Pelatihan</small>
              <strong>${formatRupiah(item.biaya)}</strong>
            </div>
            <button type="button" class="btn btn-primary btn-select-program" data-workshop-id="${item.id}">
              Daftar Program
            </button>
          </div>
        </div>
      </article>
    `;

    $container.append(cardHtml);
  }

  if (jumlahTampil === 0) {
    $container.html('<p class="loading-state">Tidak ada program pelatihan pada kategori ini.</p>');
  }
}

// 7. MENGISI PILIHAN DROPDOWN PADA FORMULIR PENDAFTARAN
function isiDropdownWorkshop() {
  const $select = $('#pilihWorkshop');
  $select.find('option:not(:first)').remove();

  for (let i = 0; i < daftarWorkshop.length; i++) {
    const ws = daftarWorkshop[i];
    $select.append(
      `<option value="${ws.id}" data-biaya="${ws.biaya}">${ws.judul} — (${formatRupiah(ws.biaya)})</option>`
    );
  }
}

// 8. RENDER TABEL PESERTA (DOM & PERULANGAN)
function renderTabelPeserta(kataKunci = '') {
  const tbody = document.getElementById('tbodyPeserta');
  const totalCountEl = document.getElementById('totalPesertaCount');
  tbody.innerHTML = '';

  const keyword = kataKunci.trim().toLowerCase();
  let nomorUrut = 0;

  for (let i = 0; i < daftarPeserta.length; i++) {
    const p = daftarPeserta[i];

    const cocokNama = p.nama.toLowerCase().includes(keyword);
    const cocokEmail = p.email.toLowerCase().includes(keyword);
    const cocokProgram = p.workshopJudul.toLowerCase().includes(keyword);
    const cocokTagihan = (p.kodeTagihan || '').toLowerCase().includes(keyword);

    if (keyword !== '' && !cocokNama && !cocokEmail && !cocokProgram && !cocokTagihan) {
      continue;
    }

    nomorUrut++;

    const isLunas = p.statusBayar === 'Lunas';
    const badgeClass = isLunas ? 'status-paid' : 'status-pending';
    const tombolBayarHtml = isLunas
      ? ''
      : `<button type="button" class="btn-pay-row" data-id="${p.id}">Konfirmasi Lunas</button>`;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td><strong>${nomorUrut}</strong></td>
      <td>
        <strong>${p.nama}</strong><br />
        <small style="color:#1d4ed8; font-weight:600;">Tagihan: ${p.kodeTagihan || '-'}</small>
      </td>
      <td>
        <div>${p.email}</div>
        <small style="color:#0d9488; font-weight:600;">WA: ${p.telepon}</small>
      </td>
      <td><strong>${p.workshopJudul}</strong></td>
      <td>
        <div>${p.tanggal}</div>
        <span class="badge-cat">${p.kategori}</span>
      </td>
      <td><strong>${formatRupiah(p.biaya)}</strong></td>
      <td><span class="status-badge ${badgeClass}">${p.statusBayar || 'Menunggu Pembayaran'}</span></td>
      <td>
        <div class="action-btn-group">
          <button type="button" class="btn-view-inv" data-id="${p.id}">Lihat Tagihan</button>
          ${tombolBayarHtml}
          <button type="button" class="btn-delete-row" data-index="${i}" data-nama="${p.nama}">
            Hapus
          </button>
        </div>
      </td>
    `;

    tbody.appendChild(tr);
  }

  if (nomorUrut === 0) {
    tbody.innerHTML = `
      <tr>
        <td colspan="8" style="text-align:center; padding:28px; color:#64748b;">
          Belum ada data peserta yang sesuai dengan pencarian.
        </td>
      </tr>
    `;
  }

  totalCountEl.textContent = nomorUrut;
}

// 9. VALIDASI FORMULIR & PENANGANAN SUBMIT
function inisialisasiFormPendaftaran() {
  const form = document.getElementById('formPendaftaran');
  const inputNama = document.getElementById('namaLengkap');
  const inputEmail = document.getElementById('emailPeserta');
  const inputTelepon = document.getElementById('noTelepon');
  const selectWorkshop = document.getElementById('pilihWorkshop');
  const inputTanggal = document.getElementById('tanggalMulai');
  const selectKategori = document.getElementById('tipePeserta');
  const selectMetode = document.getElementById('metodePembayaran');
  const inputCatatan = document.getElementById('catatanTambahan');
  const feedbackEl = document.getElementById('formFeedback');

  const hariIni = new Date().toISOString().split('T')[0];
  inputTanggal.setAttribute('min', hariIni);

  function setFieldError(inputEl, errorId, pesan) {
    const errEl = document.getElementById(errorId);
    if (pesan) {
      inputEl.classList.add('input-invalid');
      errEl.textContent = pesan;
      return false;
    } else {
      inputEl.classList.remove('input-invalid');
      errEl.textContent = '';
      return true;
    }
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    let valid = true;

    const namaVal = inputNama.value.trim();
    if (namaVal === '') {
      valid = setFieldError(inputNama, 'errNama', 'Nama lengkap wajib diisi.');
    } else if (namaVal.length < 3) {
      valid = setFieldError(inputNama, 'errNama', 'Nama lengkap minimal terdiri dari 3 karakter.');
    } else {
      setFieldError(inputNama, 'errNama', '');
    }

    const emailVal = inputEmail.value.trim();
    const regexEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (emailVal === '') {
      valid = setFieldError(inputEmail, 'errEmail', 'Alamat email wajib diisi.');
    } else if (!regexEmail.test(emailVal)) {
      valid = setFieldError(inputEmail, 'errEmail', 'Format email tidak valid (contoh: nama@domain.com).');
    } else {
      setFieldError(inputEmail, 'errEmail', '');
    }

    const telpVal = inputTelepon.value.trim();
    const regexTelp = /^(08|62)[0-9]{8,12}$/;
    if (telpVal === '') {
      valid = setFieldError(inputTelepon, 'errTelepon', 'Nomor WhatsApp wajib diisi.');
    } else if (!regexTelp.test(telpVal)) {
      valid = setFieldError(inputTelepon, 'errTelepon', 'Nomor harus berupa angka 10–14 digit diawali 08 atau 62.');
    } else {
      setFieldError(inputTelepon, 'errTelepon', '');
    }

    const wsIdVal = selectWorkshop.value;
    if (wsIdVal === '') {
      valid = setFieldError(selectWorkshop, 'errWorkshop', 'Silakan pilih salah satu program pelatihan.');
    } else {
      setFieldError(selectWorkshop, 'errWorkshop', '');
    }

    const tglVal = inputTanggal.value;
    if (tglVal === '') {
      valid = setFieldError(inputTanggal, 'errTanggal', 'Tanggal mulai pelatihan wajib dipilih.');
    } else {
      setFieldError(inputTanggal, 'errTanggal', '');
    }

    if (!valid) {
      feedbackEl.className = 'form-feedback error';
      feedbackEl.textContent = 'Pendaftaran belum dapat diproses. Periksa kembali kolom yang bertanda merah.';
      feedbackEl.classList.remove('hidden');
      return;
    }

    const workshopTerpilih = daftarWorkshop.find(function (w) {
      return w.id === wsIdVal;
    });

    const nomorAcak = Math.floor(100000 + Math.random() * 900000);
    const kodeTagihan = 'INV-' + nomorAcak;
    const metodeDipilih = selectMetode.value;

    const pesertaBaru = {
      id: 'REG-' + nomorAcak,
      kodeTagihan: kodeTagihan,
      nama: namaVal,
      email: emailVal,
      telepon: telpVal,
      workshopId: wsIdVal,
      workshopJudul: workshopTerpilih ? workshopTerpilih.judul : 'Program Workshop',
      tanggal: tglVal,
      kategori: selectKategori.value,
      metodeBayar: metodeDipilih,
      tujuanBayar: buatTujuanPembayaran(metodeDipilih, kodeTagihan),
      biaya: workshopTerpilih ? workshopTerpilih.biaya : 0,
      statusBayar: 'Menunggu Pembayaran',
      catatan: inputCatatan.value.trim()
    };

    daftarPeserta.unshift(pesertaBaru);
    simpanDataPeserta();
    renderTabelPeserta();

    feedbackEl.className = 'form-feedback success';
    feedbackEl.innerHTML = `✓ Pendaftaran tercatat untuk <strong>${pesertaBaru.nama}</strong>. Silakan selesaikan pembayaran tagihan <strong>${pesertaBaru.kodeTagihan}</strong> di bawah ini.`;
    feedbackEl.classList.remove('hidden');

    form.reset();
    document.getElementById('displayBiaya').textContent = 'Rp 0';

    // Arahkan pengguna ke panel tagihan & QRIS workshop
    tampilkanTagihanPeserta(pesertaBaru, true);
  });
}

// 10. INISIALISASI INTERAKSI JQUERY & EVENT DELEGATION
$(document).ready(function () {
  muatDataPeserta();
  renderTabelPeserta();
  ambilDataWorkshopAJAX(false);
  inisialisasiFormPendaftaran();

  $('#btnMobileNav').on('click', function () {
    $('#mainNav').toggleClass('open');
  });

  $('#btnLoadAjax').on('click', function () {
    ambilDataWorkshopAJAX(true);
  });

  $('#categoryTabs').on('click', '.tab-btn', function () {
    $('.tab-btn').removeClass('active');
    $(this).addClass('active');

    const kategoriDipilih = $(this).data('category');
    renderKatalogWorkshop(kategoriDipilih);
  });

  $('#workshopContainer').on('click', '.syllabus-toggle-btn', function () {
    const $btn = $(this);
    const $list = $btn.next('.syllabus-list');

    $list.slideToggle(220);
    const isExpanded = $btn.attr('aria-expanded') === 'true';
    $btn.attr('aria-expanded', !isExpanded);
    $btn.find('.chevron').text(isExpanded ? '▾' : '▴');
  });

  $('#workshopContainer').on('click', '.btn-select-program', function () {
    const workshopId = $(this).data('workshop-id');
    $('#pilihWorkshop').val(workshopId).trigger('change');

    $('html, body').animate(
      {
        scrollTop: $('#pendaftaran').offset().top - 80
      },
      450
    );
  });

  $('#pilihWorkshop').on('change', function () {
    const biaya = $(this).find(':selected').data('biaya') || 0;
    $('#displayBiaya').text(formatRupiah(biaya));
  });

  // Konfirmasi pembayaran dari panel tagihan
  $('#btnKonfirmasiBayar').on('click', function () {
    const pesertaId = $(this).data('id');
    if (pesertaId) {
      konfirmasiPembayaranById(pesertaId);
    }
  });

  // Menampilkan kembali tagihan & kode QRIS dari baris tabel peserta
  $('#tbodyPeserta').on('click', '.btn-view-inv', function () {
    const pesertaId = $(this).data('id');
    const peserta = daftarPeserta.find(function (item) {
      return item.id === pesertaId;
    });
    if (peserta) {
      tampilkanTagihanPeserta(peserta, true);
    }
  });

  // Konfirmasi pembayaran langsung dari baris tabel peserta
  $('#tbodyPeserta').on('click', '.btn-pay-row', function () {
    const pesertaId = $(this).data('id');
    if (pesertaId) {
      konfirmasiPembayaranById(pesertaId);
    }
  });

  $('#searchPeserta').on('keyup', function () {
    const keyword = $(this).val();
    renderTabelPeserta(keyword);
  });

  $('#tbodyPeserta').on('click', '.btn-delete-row', function () {
    const index = $(this).data('index');
    const nama = $(this).data('nama');

    if (confirm(`Apakah Anda yakin ingin menghapus data pendaftaran atas nama "${nama}"?`)) {
      daftarPeserta.splice(index, 1);
      simpanDataPeserta();
      renderTabelPeserta($('#searchPeserta').val());
    }
  });

  $('#btnResetDemo').on('click', function () {
    if (confirm('Kembalikan daftar peserta ke data contoh awal?')) {
      daftarPeserta = [...dataDemoAwal];
      simpanDataPeserta();
      $('#searchPeserta').val('');
      renderTabelPeserta();
    }
  });
});
