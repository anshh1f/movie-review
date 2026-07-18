// --- Supabase setup ---
const SUPABASE_URL = 'https://fblzmccljiofxokcnniv.supabase.co';   // e.g. https://xxxx.supabase.co
const SUPABASE_ANON_KEY = 'sb_publishable_dcMoVCOKpQQF0VUUMhhmtw_pYuWgiJD';
const supabaseclient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const stars = document.querySelectorAll('.star');
const ratingCaption = document.getElementById('ratingCaption');
const captions = { 1:'Poor', 2:'Fair', 3:'Good', 4:'Great', 5:'Masterpiece' };
let currentRating = 0;

function paintStars(value){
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

  if(currentRating === 0){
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
    review: document.getElementById('reviewText').value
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
});