window.OverviewPreview = (() => {
  const el = id => document.getElementById(id);
  const colors = ['var(--accent)', '#58b6bc', '#9987d4', '#eaa76a', '#7195d7', '#a4b2ab'];
  let observer, map, markers;

  function mix(rows) {
    const total = rows.reduce((n, r) => n + r.count, 0);
    const list = el('mix-list');
    list.replaceChildren();
    const stops = [];
    let sum = 0;
    rows.forEach(({label, count}, i) => {
      const start = sum;
      sum += count;
      if (count) stops.push(`${colors[i]} ${100 * start / total}% ${100 * sum / total}%`);
      const item = document.createElement('li');
      item.style.setProperty('--dot', colors[i]);
      item.textContent = label;
      const share = document.createElement('strong');
      const pct = total ? 100 * count / total : 0;
      share.textContent = !total ? '—' : pct && pct < 0.1 ? '<0.1%' : pct.toFixed(1) + '%';
      item.title = count.toLocaleString('en-US') + ' คัน';
      item.append(share);
      list.append(item);
    });
    el('mix-ring').style.background = total ? 'conic-gradient(' + stops.join(',') + ')' : 'var(--line)';
    el('mix-ring').textContent = total ? 'ประเภทรถ' : 'ไม่มีข้อมูล';
  }

  async function preview(params, signal) {
    const note = el('preview-note');
    try {
      const response = await fetch('/api/map?' + params, {signal});
      if (!response.ok || !window.L) throw new Error();
      const {data} = await response.json();
      if (signal.aborted) return;
      if (!data.length) {
        note.textContent = 'ไม่มีพิกัดในผลที่เลือก';
        return;
      }
      const box = el('mini-map');
      box.hidden = false;
      if (!map) {
        map = L.map(box, {zoomControl:false, dragging:false, scrollWheelZoom:false,
          doubleClickZoom:false, touchZoom:false, keyboard:false, boxZoom:false, preferCanvas:true});
        L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
          // Identify the site to OSM without sharing filter parameters.
          referrerPolicy: 'strict-origin',
          attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(map);
        markers = L.layerGroup().addTo(map);
      }
      map.invalidateSize();
      const points = data.map(r => [r.latitude, r.longitude]);
      map.fitBounds(points, {padding:[12,12], maxZoom:15, animate:false});
      for (const point of points) L.circleMarker(point, {radius:3, weight:1, color:'#294823',
        fillColor:'#b6ec65', fillOpacity:0.85, interactive:false}).addTo(markers);
      note.textContent = data.length.toLocaleString('en-US') + ' กลุ่มสำรวจบนแผนที่ · จุดที่พิกัดเดียวกันอาจซ้อนกัน';
    } catch (error) {
      if (!signal.aborted) note.textContent = 'โหลดตัวอย่างไม่ได้ ลองเปิดแผนที่เต็ม';
    }
  }

  function update(rows, params, signal) {
    mix(rows);
    observer?.disconnect();
    markers?.clearLayers();
    el('mini-map').hidden = true;
    el('preview-note').textContent = 'กำลังโหลดจุดสำรวจ…';
    observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || signal.aborted) return;
      observer.disconnect();
      preview(params, signal);
    }, {rootMargin:'160px'});
    observer.observe(document.querySelector('.preview-panel'));
  }
  return {update};
})();
