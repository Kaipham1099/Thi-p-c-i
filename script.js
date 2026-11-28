// Cá nhân hóa tên khách mời qua tham số URL: ?to=Ten+Khach
(function initGuestGreeting() {
  const params = new URLSearchParams(window.location.search);
  const guest = params.get('to') || params.get('khach');
  if (guest && guest.trim()) {
    const cleanName = guest.trim();
    const display = document.getElementById('guestNameDisplay');
    const rsvpInput = document.getElementById('rsvpName');
    if (display) display.textContent = cleanName;
    if (rsvpInput && !rsvpInput.value) rsvpInput.value = cleanName;
  }
})();

// Hiệu ứng hiện nhẹ khi cuộn (IntersectionObserver)
(function initReveal() {
  const els = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12 }
  );
  els.forEach((el) => observer.observe(el));
})();

// Đếm ngược tới 18:00 ngày 10/01/2027 (Giờ Việt Nam +07:00)
(function initCountdown() {
  const targetTime = new Date('2027-01-10T18:00:00+07:00').getTime();
  const dEl = document.getElementById('cdDays');
  const hEl = document.getElementById('cdHours');
  const mEl = document.getElementById('cdMins');
  const sEl = document.getElementById('cdSecs');

  function update() {
    const diff = targetTime - Date.now();
    if (diff <= 0) {
      dEl.textContent = '00';
      hEl.textContent = '00';
      mEl.textContent = '00';
      sEl.textContent = '00';
      return;
    }
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);

    dEl.textContent = String(days).padStart(2, '0');
    hEl.textContent = String(hours).padStart(2, '0');
    mEl.textContent = String(mins).padStart(2, '0');
    sEl.textContent = String(secs).padStart(2, '0');
  }

  update();
  setInterval(update, 1000);
})();

// Tạo lịch tháng 01/2027 (01/01/2027 là Thứ Sáu)
(function initCalendar() {
  const container = document.getElementById('calendarDays');
  if (!container) return;

  // T2=0, T3=1, T4=2, T5=3, T6=4 -> cần 4 ô trống trước ngày 1
  for (let i = 0; i < 4; i++) {
    const empty = document.createElement('span');
    empty.className = 'cal-day';
    container.appendChild(empty);
  }
  for (let day = 1; day <= 31; day++) {
    const cell = document.createElement('span');
    cell.className = 'cal-day';
    cell.textContent = day;
    if (day === 9) {
      cell.classList.add('is-ceremony');
      cell.title = '09/01/2027: Thánh Lễ Hôn Phối';
    }
    if (day === 10) {
      cell.classList.add('is-reception');
      cell.title = '10/01/2027: Tiệc Cưới Pavillon Tân Sơn Nhất';
    }
    container.appendChild(cell);
  }
})();

// Tải file lịch .ics để lưu vào Google Calendar / Apple Calendar
(function initCalendarDownload() {
  const events = {
    ceremony: {
      filename: 'thanh-le-hon-phoi-khanh-quynh.ics',
      summary: 'Thánh Lễ Hôn Phối — Đình Khánh & Đan Quỳnh',
      start: '20270109T090000',
      end: '20270109T110000',
      location: 'Giáo Xứ Thiên Ân, TP. Hồ Chí Minh',
      desc: 'Thánh Lễ Hôn Phối của Giuse Phạm Đình Khánh & Maria Nguyễn Phạm Đan Quỳnh.'
    },
    reception: {
      filename: 'tiec-cuoi-khanh-quynh.ics',
      summary: 'Tiệc Cưới — Đình Khánh & Đan Quỳnh',
      start: '20270110T180000',
      end: '20270110T213000',
      location: 'Pavillon Tân Sơn Nhất (Sảnh Grand Diamond - Tầng 4), 202 Hoàng Văn Thụ, P. Đức Nhuận, TP. HCM',
      desc: 'Đón khách 18:00 - Khai tiệc 19:00. Sự hiện diện của Quý Khách là niềm vinh hạnh cho gia đình chúng tôi.'
    }
  };

  document.querySelectorAll('[data-ics]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const data = events[btn.dataset.ics];
      if (!data) return;
      const ics = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Thiep Cuoi Khanh Quynh//VI',
        'BEGIN:VEVENT',
        `UID:${Date.now()}@khanhquynh`,
        `DTSTART;TZID=Asia/Ho_Chi_Minh:${data.start}`,
        `DTEND;TZID=Asia/Ho_Chi_Minh:${data.end}`,
        `SUMMARY:${data.summary}`,
        `LOCATION:${data.location}`,
        `DESCRIPTION:${data.desc}`,
        'END:VEVENT',
        'END:VCALENDAR'
      ].join('\r\n');

      const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = data.filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    });
  });
})();

// Xử lý RSVP & Sổ lưu bút (lưu tạm trên trình duyệt, có thể gắn Google Sheets khi dùng thật)
(function initRsvpAndWishes() {
  const STORAGE_KEY = 'rsvp_wishes_khanh_quynh_v1';
  const defaultWishes = [
    {
      name: 'Gia đình Anh Minh',
      side: 'Nhà trai (Đình Khánh)',
      count: '2',
      wish: 'Chúc hai em trăm năm hạnh phúc, luôn yêu thương và đồng hành cùng nhau nhé!'
    },
    {
      name: 'Hội bạn thân Đan Quỳnh',
      side: 'Nhà gái (Đan Quỳnh)',
      count: '4',
      wish: 'Hẹn gặp cô dâu xinh đẹp ở Pavillon Tân Sơn Nhất ngày 10/01 nha!'
    }
  ];

  const form = document.getElementById('rsvpForm');
  const statusEl = document.getElementById('rsvpStatus');
  const listEl = document.getElementById('wishesList');

  function loadWishes() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
      return Array.isArray(saved) && saved.length ? saved : defaultWishes;
    } catch {
      return defaultWishes;
    }
  }

  function renderWishes(items) {
    listEl.innerHTML = '';
    items.forEach((item) => {
      const card = document.createElement('div');
      card.className = 'wish-item';
      const top = document.createElement('div');
      top.className = 'wish-top';

      const strong = document.createElement('strong');
      strong.textContent = item.name;
      const meta = document.createElement('span');
      meta.textContent = item.count === '0' ? 'Gửi lời chúc' : `${item.count} khách · ${item.side}`;

      top.append(strong, meta);

      const p = document.createElement('p');
      p.textContent = item.wish || 'Chúc mừng hạnh phúc cô dâu & chú rể!';

      card.append(top, p);
      listEl.appendChild(card);
    });
  }

  const wishes = loadWishes();
  renderWishes(wishes);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('rsvpName').value.trim();
    const side = document.getElementById('rsvpSide').value;
    const count = document.getElementById('rsvpCount').value;
    const wish = document.getElementById('rsvpWish').value.trim();

    if (!name) return;

    const entry = { name, side, count, wish };
    wishes.unshift(entry);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(wishes.slice(0, 30)));
    } catch {
      // Ignore storage quota errors
    }

    renderWishes(wishes);
    form.reset();
    statusEl.textContent = 'Cảm ơn Quý Khách đã gửi xác nhận & lời chúc!';
    setTimeout(() => {
      statusEl.textContent = '';
    }, 5000);
  });
})();

// Modal Hộp Mừng Cưới
(function initGiftModal() {
  const modal = document.getElementById('giftModal');
  const openBtn = document.getElementById('openGiftBtn');
  const closeBtn = document.getElementById('closeGiftBtn');
  const backdrop = document.getElementById('giftBackdrop');

  if (!modal || !openBtn) return;

  const open = () => { modal.hidden = false; };
  const close = () => { modal.hidden = true; };

  openBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', close);
  backdrop.addEventListener('click', close);
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !modal.hidden) close();
  });
})();
