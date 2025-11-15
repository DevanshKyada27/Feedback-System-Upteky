const SUPABASE_URL = 'https://jgmzkyjxpfgwfupkkaop.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImpnbXpreWp4cGZnd2Z1cGtrYW9wIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjMxODQ3NzgsImV4cCI6MjA3ODc2MDc3OH0.kA-rus6Ctf5lok6Eq9D1JbfDqVOpaNKmKXV1hyPwCRc';
const SUPABASE_TABLE = 'Feedback System Table';

const _supabase = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

let feedbackData = [];

document.addEventListener("DOMContentLoaded", function () {
    setupStarRating();
    setupFormSubmission();
    fetchAndDisplayFeedbacks();
});

function setupStarRating() {
    const stars = document.querySelectorAll(".rating label");
    const inputs = document.querySelectorAll(".rating input");
    
    stars.forEach((star, index) => {
        star.addEventListener("mouseover", () => highlightStars(index, stars));
        star.addEventListener("mouseout", () => resetStars(stars, inputs));
        star.addEventListener("click", () => {
            inputs[index].checked = true;
            resetStars(stars, inputs);
        });
    });
}

function highlightStars(index, stars) {
    stars.forEach((star, i) => {
        star.style.color = i <= index ? "rgb(137, 18, 137)" : "rgba(255, 255, 255, 0.6)";
    });
}

function resetStars(stars, inputs) {
    const selected = document.querySelector(".rating input:checked");
    if (selected) {
        const value = selected.value - 1; 
        highlightStars(value, stars);
    } else {
        stars.forEach(star => star.style.color = "rgba(255, 255, 255, 0.6)");
    }
}

function setupFormSubmission() {
    const form = document.getElementById('feedback-form');
    const submitButton = form.querySelector('.submit-button');
    const buttonText = form.querySelector('.button-text');
    const buttonLoader = form.querySelector('.loader');

    form.addEventListener('submit', async (e) => {
        e.preventDefault(); 
        submitButton.disabled = true;
        buttonText.textContent = 'Submitting...';
        buttonLoader.classList.remove('hidden');

        const name = document.getElementById('name-input').value;
        const email = document.getElementById('email-input').value;
        const message = document.getElementById('comments').value;
        const ratingInput = document.querySelector('input[name="rating"]:checked');
        const rating = ratingInput ? parseInt(ratingInput.value) : null; 

        const formData = {
            name: name,
            email: email,
            message: message,
            rating: rating,
        };

        const { data, error } = await _supabase
            .from(SUPABASE_TABLE)
            .insert([formData]);

        if (error) {
            console.error('Error submitting feedback:', error);
            alert('Error: Could not submit feedback. ' + error.message);
            submitButton.disabled = false;
            buttonText.textContent = 'Submit';
            buttonLoader.classList.add('hidden');
        } else {
            console.log('Feedback submitted successfully:', data);
            alert('Feedback submitted successfully!');
            
            submitButton.disabled = false;
            buttonText.textContent = 'Submit';
            buttonLoader.classList.add('hidden');
            form.reset();
            resetStars(document.querySelectorAll(".rating label"), document.querySelectorAll(".rating input"));
            
            fetchAndDisplayFeedbacks(); 
        }
    });
}

async function fetchAndDisplayFeedbacks() {
    const feedbackList = document.getElementById('feedback-list');
    const loader = document.getElementById('feedback-loader');

    loader.classList.remove('hidden');
    feedbackList.innerHTML = '';

    try {
        const { data, error } = await _supabase
            .from(SUPABASE_TABLE)
            .select('*')
            .order('createdAt', { ascending: false });

        if (error) {
            throw error;
        }
        
        feedbackData = data; 
        
        if (data.length === 0) {
            loader.textContent = 'No feedback submitted yet.';
        } else {
            loader.classList.add('hidden');
        }

        let ratingSum = 0;
        let ratingCount = 0;
        let positiveFeedbacks = 0;
        let negativeFeedbacks = 0;

        data.forEach(feedback => {

            if (feedback.rating) {
                ratingSum += feedback.rating;
                ratingCount++;
                if (feedback.rating >= 4) {
                    positiveFeedbacks++;
                }
                if (feedback.rating <= 2) {
                    negativeFeedbacks++;
                }
            }

            const card = document.createElement('div');
            card.className = 'feedback-card';
            card.dataset.id = feedback.id; 

            let ratingHTML = '';
            if (feedback.rating) {
                for (let i = 0; i < 5; i++) {
                    ratingHTML += `<i class="fas fa-star" style="color: ${i < feedback.rating ? '#EAB308' : '#ddd'}"></i>`;
                }
            } else {
                ratingHTML = 'No rating';
            }

            let readableDate = feedback.createdAt;
            if (readableDate) {
                readableDate = readableDate.split('.')[0]; // Removes milliseconds
            }
            
            card.innerHTML = `
                <div class="card-header">
                    <div class="user-info">
                        <strong>${feedback.name}</strong>
                        <span>${feedback.email}</span>
                    </div>
                    <div class="card-rating">
                        ${ratingHTML}
                    </div>
                </div>
                <p class="card-message">${feedback.message || '<i>No message left.</i>'}</p>
                <div class="card-footer">
                    <span class="card-date">${readableDate}</span>
                    <div class="card-actions">
                        <button class="like-button" title="Like">
                            <i class="fas fa-heart"></i>
                            <span class="like-count">${feedback.likes || 0}</span>
                        </button>
                        <button class="delete-button" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
            `;
            
            card.querySelector('.like-button').addEventListener('click', () => handleLikeClick(feedback.id));
            card.querySelector('.delete-button').addEventListener('click', () => handleDeleteClick(feedback.id));
            
            feedbackList.appendChild(card);
        });

        const avgRating = ratingCount > 0 ? (ratingSum / ratingCount).toFixed(1) : 'N/A';

        document.getElementById('total-count').textContent = data.length;
        document.getElementById('avg-rating').textContent = avgRating;
        document.getElementById('positive-count').textContent = positiveFeedbacks;
        document.getElementById('negative-count').textContent = negativeFeedbacks;

    } catch (error) {
        console.error('Error fetching feedback:', error);
        loader.textContent = `Error: ${error.message}`;
    }
}

async function handleLikeClick(feedbackId) {
    const feedback = feedbackData.find(f => f.id === feedbackId);
    if (!feedback) return;

    const currentLikes = feedback.likes || 0;
    const newLikes = currentLikes + 1;

    const card = document.querySelector(`.feedback-card[data-id="${feedbackId}"]`);
    const likeButton = card.querySelector('.like-button');
    const likeCount = card.querySelector('.like-count');
    
    likeButton.classList.add('liked');
    likeCount.textContent = newLikes;
    likeButton.disabled = true;

    const { error } = await _supabase
        .from(SUPABASE_TABLE)
        .update({ likes: newLikes })
        .eq('id', feedbackId);

    if (error) {
        console.error('Error updating likes:', error);
        likeButton.classList.remove('liked');
        likeCount.textContent = currentLikes;
        likeButton.disabled = false;
        alert('Could not update like. Please try again.');
    } else {
        feedback.likes = newLikes;
        likeButton.disabled = false;
    }
}

async function handleDeleteClick(feedbackId) {
    if (!confirm('Are you sure you want to delete this feedback?')) {
        return;
    }

    const { error } = await _supabase
        .from(SUPABASE_TABLE)
        .delete()
        .eq('id', feedbackId);

    if (error) {
        console.error('Error deleting feedback:', error);
        alert('Could not delete feedback. ' + error.message);
    } else {
        const card = document.querySelector(`.feedback-card[data-id="${feedbackId}"]`);
        if (card) {
            card.style.opacity = '0';
            setTimeout(() => card.remove(), 300);
        }
        feedbackData = feedbackData.filter(f => f.id !== feedbackId);
    }
}