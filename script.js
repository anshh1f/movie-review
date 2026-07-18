// --- Supabase setup ---
const SUPABASE_URL = 'https://fblzmccljiofxokcnniv.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_dcMoVCOKpQQF0VUUMhhmtw_pYuWgiJD';
const supabaseclient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// =====================================================
// AUTH PAGE (auth.html) — detected by #authForm
// =====================================================
if (document.getElementById('authForm')) {

  const authForm = document.getElementById('authForm');
  const authBtn = document.getElementById('authBtn');
  const statusEl = document.getElementById('status');
  const modeLogin = document.getElementById('modeLogin');
  const modeRegister = document.getElementById('modeRegister');
  const pageTitle = document.getElementById('pageTitle');
  const pageSub = document.getElementById('pageSub');

  let mode = 'login';

  // If already signed in, skip straight to the app
  supabaseclient.auth.getSession().then(({ data }) => {
    if (data.session) window.location.href = 'index.html';
  });

  function setMode(newMode) {
    mode = newMode;
    const isLogin = mode === 'login';
    modeLogin.classList.toggle('active', isLogin);
    modeRegister.classList.toggle('active', !isLogin);
    authBtn.textContent = isLogin ? 'Sign In' : 'Create Account';
    pageTitle.textContent = isLogin ? 'Welcome Back' : 'Join the Screening';
    pageSub.textContent = isLogin
      ? 'Sign in to rate movies and share your reviews.'
      : 'Create an account to start reviewing movies.';
    statusEl.classList.remove('show');
  }

  modeLogin.addEventListener('click', () => setMode('login'));
  modeRegister.addEventListener('click', () => setMode('register'));

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    authBtn.disabled = true;
    authBtn.textContent = mode === 'login' ? 'Signing In...' : 'Creating...';
    statusEl.classList.remove('show');

    let result;
    if (mode === 'login') {
      result = await supabaseclient.auth.signInWithPassword({ email, password });
    } else {
      result = await supabaseclient.auth.signUp({ email, password });
    }

    authBtn.disabled = false;

    if (result.error) {
      statusEl.textContent = result.error.message;
      statusEl.style.color = '#c41e3a';
      statusEl.classList.add('show');
      authBtn.textContent = mode === 'login' ? 'Sign In' : 'Create Account';
      return;
    }

    if (mode === 'login') {
      window.location.href = 'index.html';
    } else {
      // If email confirmation is required, there won't be a session yet
      if (result.data.session) {
        window.location.href = 'index.html';
      } else {
        statusEl.textContent = 'Account created — check your email to confirm, then log in.';
        statusEl.style.color = '#d4af37';
        statusEl.classList.add('show');
        setMode('login');
      }
    }
  });
}

// =====================================================
// REVIEW PAGE (index.html) — detected by #reviewForm
// =====================================================
if (document.getElementById('reviewForm')) {

  let currentUser = null;

  // Guard: must be logged in
  supabaseclient.auth.getSession().then(({ data }) => {
    if (!data.session) {
      window.location.href = 'auth.html';
    } else {
      currentUser = data.session.user;
      document.getElementById('userEmail').textContent = currentUser.email;
      loadReviews();
    }
  });

  document.getElementById('logoutBtn').addEventListener('click', async () => {
    await supabaseclient.auth.signOut();
    window.location.href = 'auth.html';
  });

  const stars = document.querySelectorAll('.star');
  const ratingCaption = document.getElementById('ratingCaption');
  const captions = { 1: 'Poor', 2: 'Fair', 3: 'Good', 4: 'Great', 5: 'Masterpiece' };
  let currentRating = 0;

  function paintStars(value) {
    stars.forEach(s => {
      s.classList.toggle('active', Number(s.dataset.value) <= value);
    });
  }

  stars.forEach(star => {
    star.addEventListener('mouseenter', () => paintStars(Number(star.dataset.value)));
    star.addEventListener('mouseleave', () => paintStars(currentRating));
    star.addEventListener('click', () => {
      currentRating = Number(star.dataset.value);
      paintStars(currentRating);
      ratingCaption.textContent = captions[currentRating];
    });
  });

  const recYes = document.getElementById('recYes');
  const recNo = document.getElementById('recNo');
  let recommend = null;

  recYes.addEventListener('click', () => {
    recommend = true;
    recYes.classList.add('selected-yes');
    recNo.classList.remove('selected-no');
  });
  recNo.addEventListener('click', () => {
    recommend = false;
    recNo.classList.add('selected-no');
    recYes.classList.remove('selected-yes');
  });

  const form = document.getElementById('reviewForm');
  const status = document.getElementById('status');

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (currentRating === 0) {
      ratingCaption.textContent = 'Please select a star rating.';
      ratingCaption.style.color = '#c41e3a';
      return;
    }

    const data = {
      title: document.getElementById('movieTitle').value,
      genre: document.getElementById('genre').value,
      reviewer: document.getElementById('reviewerName').value,
      rating: currentRating,
      recommend: recommend,
      review: document.getElementById('reviewText').value,
      user_id: currentUser ? currentUser.id : null
    };

    const submitBtn = form.querySelector('button.submit');
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';

    const { error } = await supabaseclient.from('reviews').insert([data]);

    submitBtn.disabled = false;
    submitBtn.textContent = 'Submit Review';

    if (error) {
      status.textContent = 'Something went wrong — try again.';
      status.style.color = '#c41e3a';
      status.classList.add('show');
      console.error(error);
      return;
    }

    status.textContent = 'Review submitted — thank you!';
    status.style.color = '';
    status.classList.add('show');
    form.reset();
    currentRating = 0;
    paintStars(0);
    ratingCaption.textContent = '';
    ratingCaption.style.color = '';
    recYes.classList.remove('selected-yes');
    recNo.classList.remove('selected-no');

    setTimeout(() => status.classList.remove('show'), 3000);

    loadReviews();
  });

  async function loadReviews() {
    const listEl = document.getElementById('reviewList');
    const { data, error } = await supabaseclient
      .from('reviews')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      listEl.innerHTML = '<div class="empty">Couldn\'t load reviews.</div>';
      console.error(error);
      return;
    }

    if (!data || data.length === 0) {
      listEl.innerHTML = '<div class="empty">No reviews yet — be the first!</div>';
      return;
    }

    listEl.innerHTML = data.map(r => {
      const filled = '★'.repeat(r.rating);
      const empty = '☆'.repeat(5 - r.rating);
      const recClass = r.recommend ? 'rec-yes' : 'rec-no';
      const recText = r.recommend ? 'Recommends it' : 'Does not recommend';
      const when = r.created_at ? new Date(r.created_at).toLocaleDateString() : '';
      return `
        <div class="review-card">
          <div class="row1">
            <span class="movie">${escapeHtml(r.title)}</span>
            <span class="genre">${escapeHtml(r.genre)}</span>
          </div>
          <div class="stars-mini">${filled}${empty}</div>
          <div class="body">${escapeHtml(r.review)}</div>
          <div class="meta">
            <span>${escapeHtml(r.reviewer)}</span>
            <span class="${recClass}">${recText}</span>
          </div>
          <div class="meta"><span>${when}</span><span></span></div>
        </div>`;
    }).join('');
  }

  function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, m => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[m]));
  }
}