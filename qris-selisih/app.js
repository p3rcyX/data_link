(() => {
  "use strict";

  let results = [];

  function normalize(value){
    return String(value ?? "").trim().toLowerCase();
  }

  function parseLines(text){
    return text
      .split(/\r?\n/)
      .map(line => line.replace(/"/g, "").trim())
      .filter(line => line !== "");
  }

  function providerOf(value){
    if (/^xpay/i.test(value)) return "XPay";
    if (/^kitatrust/i.test(value)) return "KITATRUST";
    if (/^\d+_\d+$/.test(value)) return "Angka Acak";
    return "Lainnya";
  }

  function makeCountMap(rows){
    const map = new Map();
    rows.forEach(value => {
      const key = normalize(value);
      if(!map.has(key)){
        map.set(key, { value, count: 0 });
      }
      map.get(key).count++;
    });
    return map;
  }

  function runCrosscheck(){
    const raw1 = parseLines(document.getElementById("qr-data1").value);
    const raw2 = parseLines(document.getElementById("qr-data2").value);

    if(raw1.length === 0 || raw2.length === 0){
      alert("Data 1 dan Data 2 wajib diisi.");
      return;
    }

    const provider = document.getElementById("qr-providerFilter").value;
    const rows1 = raw1.filter(value => provider === "ALL" || providerOf(value) === provider);
    const rows2 = raw2.filter(value => provider === "ALL" || providerOf(value) === provider);
    document.getElementById("qr-providerInfo").textContent = "Hasil terakhir: " + (provider === "ALL" ? "Semua Provider" : provider === "Angka Acak" ? "Pay2Mih (Angka Acak)" : provider) + " | Data 1: " + rows1.length + " / " + raw1.length + " | Data 2: " + rows2.length + " / " + raw2.length;
    const map1 = makeCountMap(rows1);
    const map2 = makeCountMap(rows2);

    results = [];
    let sameCount = 0;
    let missing1 = 0;
    let missing2 = 0;

    const allKeys = new Set([...map1.keys(), ...map2.keys()]);

    allKeys.forEach(key => {
      const item1 = map1.get(key);
      const item2 = map2.get(key);
      const count1 = item1 ? item1.count : 0;
      const count2 = item2 ? item2.count : 0;
      const same = Math.min(count1, count2);
      sameCount += same;

      if(count1 > count2){
        const diffCount = count1 - count2;
        for(let i = 0; i < diffCount; i++){
          results.push({
            status: "TIDAK ADA DI DATA 2",
            source: "DATA 1",
            value: item1.value
          });
          missing2++;
        }
      }

      if(count2 > count1){
        const diffCount = count2 - count1;
        for(let i = 0; i < diffCount; i++){
          results.push({
            status: "TIDAK ADA DI DATA 1",
            source: "DATA 2",
            value: item2.value
          });
          missing1++;
        }
      }
    });

    document.getElementById("qr-totalData1").innerText = rows1.length;
    document.getElementById("qr-totalData2").innerText = rows2.length;
    document.getElementById("qr-totalSame").innerText = sameCount;
    document.getElementById("qr-missingData1").innerText = missing1;
    document.getElementById("qr-missingData2").innerText = missing2;

    renderTable();
  }

  function renderTable(){
    const table = document.getElementById("qr-resultTable");
    const search = normalize(document.getElementById("qr-searchInput").value);
    const statusFilter = document.getElementById("qr-statusFilter").value;
    const sourceFilter = document.getElementById("qr-sourceFilter").value;

    const filtered = results.filter(item => {
      const text = normalize(`${item.status} ${item.source} ${item.value}`);
      const matchSearch = text.includes(search);
      const matchStatus = statusFilter === "ALL" || item.status === statusFilter;
      const matchSource = sourceFilter === "ALL" || item.source === sourceFilter;
      return matchSearch && matchStatus && matchSource;
    });

    if(filtered.length === 0){
      table.innerHTML = `<tr><td colspan="5" class="qr-empty">Tidak ada data selisih yang sesuai filter.</td></tr>`;
      return;
    }

    table.innerHTML = filtered.map((item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td><span class="${item.status === "TIDAK ADA DI DATA 2" ? "qr-badge qr-badge-d1" : "qr-badge qr-badge-d2"}">${escapeHtml(item.status)}</span></td>
        <td>${escapeHtml(item.source)}</td>
        <td>
          <div class="qr-note-box">
            Data ini ada di <strong>${escapeHtml(item.source)}</strong>, tetapi tidak ditemukan di <strong>${item.status === "TIDAK ADA DI DATA 2" ? "Data 2" : "Data 1"}</strong>.
          </div>
        </td>
        <td>
          <div class="qr-result-box">
            <span class="qr-result-title">Data Selisih</span>
            <div class="qr-result-value">${escapeHtml(item.value)}</div>
          </div>
        </td>
      </tr>
    `).join("");
  }

  function escapeHtml(text){
    return String(text)
      .replace(/&/g,"&amp;")
      .replace(/</g,"&lt;")
      .replace(/>/g,"&gt;")
      .replace(/"/g,"&quot;")
      .replace(/'/g,"&#039;");
  }

  function downloadCSV(){
    if(results.length === 0){
      alert("Belum ada hasil untuk didownload.");
      return;
    }

    const csvHeader = ["No","Status Crosscheck","Sumber","Data Selisih"];
    const csvRows = results.map((item, index) => [
      index + 1,
      item.status,
      item.source,
      item.value
    ]);

    const csvContent = [csvHeader, ...csvRows]
      .map(row => row.map(value => `"${String(value).replace(/"/g,'""')}"`).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "hasil_crosscheck_selisih.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function loadExample(){
    document.getElementById("qr-data1").value = `XPay2493693417786912632553
XPay2602611317786052264157
XPay2070551817786913600828`;

    document.getElementById("qr-data2").value = `XPay2493693417786912632553
XPay2070551817786913600828
XPay9999999999999999999999`;
  }

  function resetAll(){
    document.getElementById("qr-data1").value = "";
    document.getElementById("qr-data2").value = "";
    document.getElementById("qr-searchInput").value = "";
    document.getElementById("qr-statusFilter").value = "ALL";
    document.getElementById("qr-sourceFilter").value = "ALL";

    results = [];
    document.getElementById("qr-providerFilter").value = "ALL";
    document.getElementById("qr-providerInfo").textContent = "";

    document.getElementById("qr-totalData1").innerText = 0;
    document.getElementById("qr-totalData2").innerText = 0;
    document.getElementById("qr-totalSame").innerText = 0;
    document.getElementById("qr-missingData1").innerText = 0;
    document.getElementById("qr-missingData2").innerText = 0;

    document.getElementById("qr-resultTable").innerHTML = `<tr><td colspan="5" class="qr-empty">Belum ada hasil. Silakan jalankan crosscheck.</td></tr>`;
  }

  document.getElementById("qr-run").addEventListener("click", runCrosscheck);
  document.getElementById("qr-example").addEventListener("click", loadExample);
  document.getElementById("qr-download").addEventListener("click", downloadCSV);
  document.getElementById("qr-reset").addEventListener("click", resetAll);
  document.getElementById("qr-searchInput").addEventListener("input", renderTable);
  document.getElementById("qr-statusFilter").addEventListener("change", renderTable);
  document.getElementById("qr-sourceFilter").addEventListener("change", renderTable);
  document.getElementById("qr-providerFilter").addEventListener("change", () => {
    const info = document.getElementById("qr-providerInfo");
    if (info.textContent && !info.textContent.includes(" | Pilihan berubah")) info.textContent += " | Pilihan berubah: jalankan crosscheck kembali.";
  });

})();
