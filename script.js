// 1. DOM selection
const feed = document.querySelector('#feed');
const stories = document.querySelectorAll('.story');
const plusButton = document.querySelector('#plus');
const heartButton = document.querySelector('#heart');
const footerIcons = document.querySelectorAll('#footer svg');

let posts = document.querySelectorAll('.post');
let storyNumber = 0;
let storyTimer;

// Add a simple id to every post so its state can be remembered.
posts.forEach(function (post, index) {
    post.dataset.postId = 'post-' + (index + 1);
});

function getPostId(post) {
    return post.dataset.postId;
}

function showMessage(message) {
    let messageBox = document.querySelector('.small-message');

    if (!messageBox) {
        messageBox = document.createElement('div');
        messageBox.className = 'small-message';
        document.body.appendChild(messageBox);
    }

    messageBox.textContent = message;
    messageBox.classList.add('show-message');

    setTimeout(function () {
        messageBox.classList.remove('show-message');
    }, 2000);
}

// 2. Like and unlike
function changeLike(post, shouldLike) {
    const likeButton = post.querySelector('.like');
    const likeText = post.querySelector('.likes');
    let currentLikes = getNumber(likeText.textContent);

    likeButton.classList.toggle('liked', shouldLike);
    likeText.textContent = formatNumber(shouldLike ? currentLikes + 1 : currentLikes - 1) + ' likes';

    if (shouldLike) {
        likeButton.classList.add('heart-pop');
        setTimeout(function () {
            likeButton.classList.remove('heart-pop');
        }, 300);
        likedPosts.add(getPostId(post));
    } else {
        likedPosts.delete(getPostId(post));
    }

    saveData();
}

function toggleLike(post) {
    changeLike(post, !post.querySelector('.like').classList.contains('liked'));
}

// 3. Double-click like
function showBigHeart(post) {
    const heart = document.createElement('div');
    heart.className = 'big-heart';
    heart.textContent = '♥';
    post.querySelector('.post-image').appendChild(heart);

    setTimeout(function () {
        heart.remove();
    }, 800);
}

// 4. Save and unsave
function toggleSave(post) {
    const saveButton = post.querySelector('.save');
    const isSaved = saveButton.classList.toggle('saved');

    if (isSaved) {
        savedPosts.add(getPostId(post));
        showMessage('Post saved');
    } else {
        savedPosts.delete(getPostId(post));
        showMessage('Post unsaved');
    }

    saveData();
}

// 5. Comments
function getCommentBox(post) {
    let commentBox = post.querySelector('.comment-box');

    if (!commentBox) {
        commentBox = document.createElement('div');
        commentBox.className = 'comment-box';
        commentBox.innerHTML = '<div class="comment-list"></div>' +
            '<form class="comment-form"><input type="text" placeholder="Write a comment..." aria-label="Write a comment"><button type="submit">Post</button></form>';
        post.querySelector('.post-details').appendChild(commentBox);
    }

    return commentBox;
}

function updateComments(post) {
    const commentBox = getCommentBox(post);
    const commentList = commentBox.querySelector('.comment-list');
    const comments = commentsByPost[getPostId(post)] || [];
    commentList.innerHTML = '';

    comments.forEach(function (comment) {
        const commentItem = document.createElement('p');
        commentItem.innerHTML = '<strong>You</strong> ' + comment;
        commentList.appendChild(commentItem);
    });
}

function openComments(post) {
    const commentBox = getCommentBox(post);
    commentBox.classList.toggle('comments-open');
    updateComments(post);

    if (commentBox.classList.contains('comments-open')) {
        commentBox.querySelector('input').focus();
    }
}

function updateCommentCount(post) {
    const commentText = post.querySelector('.comments');
    const oldCount = commentText.dataset.baseCount || getNumber(commentText.textContent);
    const newCount = Number(oldCount) + (commentsByPost[getPostId(post)] || []).length;
    commentText.textContent = 'View all ' + formatNumber(newCount) + ' comments';
}

// 6. Sharing
function sharePost(post) {
    const postLink = window.location.href.split('#')[0] + '#' + getPostId(post);
    const shareDetails = {
        title: 'Instagram Clone post',
        text: post.querySelector('.caption').textContent.trim(),
        url: postLink
    };

    if (navigator.share) {
        navigator.share(shareDetails).then(function () {
            showMessage('Post shared');
        }).catch(function () {
            // The user may close the share window, so no error is needed.
        });
    } else if (navigator.clipboard) {
        navigator.clipboard.writeText(postLink).then(function () {
            showMessage('Post link copied');
        }).catch(function () {
            showMessage('Could not copy the post link');
        });
    } else {
        showMessage('Copy this link: ' + postLink);
    }
}

// 7. Story viewer
function makeStoryViewer() {
    if (document.querySelector('.story-viewer')) return;

    const viewer = document.createElement('div');
    viewer.className = 'story-viewer';
    viewer.innerHTML = '<div class="story-progress"></div>' +
        '<button class="close-story">×</button>' +
        '<button class="previous-story">‹</button>' +
        '<div class="story-content"><img><h2></h2></div>' +
        '<button class="next-story">›</button>';
    document.body.appendChild(viewer);

    viewer.querySelector('.close-story').addEventListener('click', closeStory);
    viewer.querySelector('.previous-story').addEventListener('click', function () {
        showStory(storyNumber - 1);
    });
    viewer.querySelector('.next-story').addEventListener('click', function () {
        showStory(storyNumber + 1);
    });
}

function showStory(number) {
    makeStoryViewer();
    storyNumber = (number + stories.length) % stories.length;
    const story = stories[storyNumber];
    const viewer = document.querySelector('.story-viewer');
    const storyImage = story.querySelector('img');
    const storyName = story.querySelector('p').textContent;

    viewer.querySelector('.story-content img').src = storyImage.src;
    viewer.querySelector('.story-content img').alt = storyName;
    viewer.querySelector('.story-content h2').textContent = storyName;
    viewer.querySelector('.story-progress').style.width = ((storyNumber + 1) / stories.length) * 100 + '%';
    viewer.classList.add('viewer-open');

    clearTimeout(storyTimer);
    storyTimer = setTimeout(function () {
        showStory(storyNumber + 1);
    }, 4000);
}

function closeStory() {
    document.querySelector('.story-viewer').classList.remove('viewer-open');
    clearTimeout(storyTimer);
}

// 8. Create post
function openCreatePost() {
    if (document.querySelector('.create-post-popup')) return;

    const popup = document.createElement('div');
    popup.className = 'popup-background create-post-popup';
    popup.innerHTML = '<div class="popup-card"><button class="popup-close">×</button>' +
        '<h2>Create a post</h2><form id="create-post-form">' +
        '<input type="file" id="new-post-image" accept="image/*" required>' +
        '<textarea id="new-post-caption" placeholder="Write a caption..."></textarea>' +
        '<button type="submit">Share post</button></form></div>';
    document.body.appendChild(popup);

    popup.querySelector('.popup-close').addEventListener('click', function () {
        popup.remove();
    });
    popup.querySelector('form').addEventListener('submit', addNewPost);
}

function addNewPost(event) {
    event.preventDefault();
    const imageInput = document.querySelector('#new-post-image');
    const captionInput = document.querySelector('#new-post-caption');
    const file = imageInput.files[0];

    if (!file) return;

    const reader = new FileReader();
    reader.onload = function () {
        const newPost = document.createElement('article');
        const newId = 'post-' + Date.now();
        newPost.className = 'post';
        newPost.dataset.postId = newId;
        newPost.innerHTML = '<div class="post-header"><img src="https://i.pravatar.cc/100?img=12" alt="Profile Picture"><p>Your profile</p><svg viewBox="0 0 24 24" height="24" width="24" fill="black"><path d="M3,18V16H21v2H3Zm0-5V11H21v2H3ZM3,8V6H21V8H3Z"/></svg></div>' +
            '<div class="post-image"><img src="' + reader.result + '" alt="New post"></div>' +
            '<div class="post-action"><div class="like"><svg viewBox="0 0 24 24" height="24" width="24" fill="black"><path d="M12,21l-1.45-1.3q-2.53-2.27-4.18-3.92q-1.65-1.65-2.63-2.96Q2.78,11.5 2.39,10.4T2,8.15Q2,5.8 3.58,4.22T7.5,2.65q1.3 0 2.48.55T12,4.75q.85-1 2.03-1.55T16.5,2.65q2.35 0 3.93 1.57T22,8.15q0 1.15-.39 2.25t-1.36 2.41q-.97 1.31-2.63 2.96Q15.97,17.02 12,21Z"/></svg></div><div class="comment"><svg viewBox="0 0 24 24" height="24" width="24" fill="black"><path d="M22,22l-4-4H4q-.82 0-1.41-.59T2,16V4q0-.83.59-1.41T4,2H20q.83 0 1.41.59T22,4V22ZM4,16H18.85L20,17.13V4H4V16Z"/></svg></div><div class="share"><svg viewBox="0 0 24 24" height="24" width="24" fill="black"><path d="M3,20V4l19,8L3,20Zm2-3 11.85-5L5,7v3.5L11,12 5,13.5V17Z"/></svg></div><div class="save"><svg viewBox="0 0 24 24" height="24" width="24" fill="black"><path d="M5,21V5q0-.83.59-1.41T7,3H17q.82 0 1.41.59T19,5V21l-7-3-7,3Zm2-3.05 5-2.15 5,2.15V5H7v12.95Z"/></svg></div></div>' +
            '<div class="post-details"><p class="likes">0 likes</p><p class="caption"><strong>Your profile</strong> ' + escapeText(captionInput.value) + '</p><p class="comments" data-base-count="0">View all 0 comments</p><p class="time">JUST NOW</p></div>';
        feed.prepend(newPost);
        posts = document.querySelectorAll('.post');
        createdPosts.push({ id: newId, image: reader.result, caption: captionInput.value });
        saveData();
        document.querySelector('.create-post-popup').remove();
        showMessage('Post added');
    };
    reader.readAsDataURL(file);
}

function escapeText(text) {
    return text.replace(/[&<>"']/g, function (character) {
        return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'}[character];
    });
}

// 9. Notifications
function openNotifications() {
    const popup = document.createElement('div');
    popup.className = 'popup-background temporary-popup';
    popup.innerHTML = '<div class="popup-card"><button class="popup-close">Close</button><h2>Notifications</h2><p>Alex liked your post.</p><p>Priya commented on your photo.</p><p>Sam started following you.</p></div>';
    document.body.appendChild(popup);
    popup.querySelector('.popup-close').addEventListener('click', function () { popup.remove(); });
}

// 10. Post menu
function openPostMenu(post) {
    const menu = document.createElement('div');
    menu.className = 'post-menu';
    menu.innerHTML = '<button class="menu-save">Save</button><button class="menu-share">Share</button><button class="menu-cancel">Cancel</button>';
    post.appendChild(menu);

    menu.querySelector('.menu-save').addEventListener('click', function () { toggleSave(post); menu.remove(); });
    menu.querySelector('.menu-share').addEventListener('click', function () { sharePost(post); menu.remove(); });
    menu.querySelector('.menu-cancel').addEventListener('click', function () { menu.remove(); });
}

// 11. Bottom navigation
function showDemoPopup(title, text) {
    const popup = document.createElement('div');
    popup.className = 'popup-background temporary-popup';
    popup.innerHTML = '<div class="popup-card"><button class="popup-close">Close</button><h2>' + title + '</h2><p>' + text + '</p></div>';
    document.body.appendChild(popup);
    popup.querySelector('.popup-close').addEventListener('click', function () { popup.remove(); });
}

function openSearch() {
    let searchBox = document.querySelector('.search-box');
    if (searchBox) {
        searchBox.remove();
        return;
    }

    searchBox = document.createElement('input');
    searchBox.className = 'search-box';
    searchBox.placeholder = 'Search posts...';
    document.querySelector('main').prepend(searchBox);
    searchBox.focus();
    searchBox.addEventListener('input', function () {
        const searchText = searchBox.value.toLowerCase();
        posts.forEach(function (post) {
            const postText = post.textContent.toLowerCase();
            post.style.display = postText.includes(searchText) ? '' : 'none';
        });
    });
}

function openProfile() {
    showDemoPopup('Your profile', 'This is a simple profile popup for the learning project.');
}

// 12. Local storage
const likedPosts = new Set(JSON.parse(localStorage.getItem('likedPosts') || '[]'));
const savedPosts = new Set(JSON.parse(localStorage.getItem('savedPosts') || '[]'));
const commentsByPost = JSON.parse(localStorage.getItem('commentsByPost') || '{}');
const createdPosts = JSON.parse(localStorage.getItem('createdPosts') || '[]');

function saveData() {
    localStorage.setItem('likedPosts', JSON.stringify(Array.from(likedPosts)));
    localStorage.setItem('savedPosts', JSON.stringify(Array.from(savedPosts)));
    localStorage.setItem('commentsByPost', JSON.stringify(commentsByPost));
    localStorage.setItem('createdPosts', JSON.stringify(createdPosts));
}

function getNumber(text) {
    const cleanText = text.replace(/,/g, '').toUpperCase();
    const number = parseFloat(cleanText);
    if (cleanText.includes('M')) return Math.round(number * 1000000);
    if (cleanText.includes('K')) return Math.round(number * 1000);
    return number || 0;
}

function formatNumber(number) {
    if (number >= 1000000) return (number / 1000000).toFixed(1).replace('.0', '') + 'M';
    if (number >= 1000) return (number / 1000).toFixed(1).replace('.0', '') + 'K';
    return number.toLocaleString();
}

function loadSavedState() {
    posts = document.querySelectorAll('.post');
    posts.forEach(function (post) {
        const id = getPostId(post);
        const commentText = post.querySelector('.comments');
        const likeText = post.querySelector('.likes');
        const baseLikes = getNumber(likeText.textContent);
        commentText.dataset.baseCount = getNumber(commentText.textContent);
        likeText.dataset.baseCount = baseLikes;
        if (likedPosts.has(id)) {
            post.querySelector('.like').classList.add('liked');
            likeText.textContent = formatNumber(baseLikes + 1) + ' likes';
        }
        if (savedPosts.has(id)) post.querySelector('.save').classList.add('saved');
        updateCommentCount(post);
    });
}

function loadCreatedPosts() {
    createdPosts.forEach(function (savedPost) {
        const post = document.createElement('article');
        post.className = 'post';
        post.dataset.postId = savedPost.id;
        post.innerHTML = '<div class="post-header"><img src="https://i.pravatar.cc/100?img=12" alt="Profile Picture"><p>Your profile</p><svg viewBox="0 0 24 24" height="24" width="24" fill="black"><path d="M3,18V16H21v2H3Zm0-5V11H21v2H3ZM3,8V6H21V8H3Z"/></svg></div><div class="post-image"><img src="' + savedPost.image + '" alt="Saved post"></div><div class="post-action"><div class="like"><svg viewBox="0 0 24 24" height="24" width="24" fill="black"><path d="M12,21l-1.45-1.3q-2.53-2.27-4.18-3.92q-1.65-1.65-2.63-2.96Q2.78,11.5 2.39,10.4T2,8.15Q2,5.8 3.58,4.22T7.5,2.65q1.3 0 2.48.55T12,4.75q.85-1 2.03-1.55T16.5,2.65q2.35 0 3.93 1.57T22,8.15q0,1.15-.39 2.25t-1.36 2.41q-.97 1.31-2.63 2.96Q15.97,17.02 12,21Z"/></svg></div><div class="comment"><svg viewBox="0 0 24 24" height="24" width="24" fill="black"><path d="M22,22l-4-4H4q-.82 0-1.41-.59T2,16V4q0-.83.59-1.41T4,2H20q.83 0 1.41.59T22,4V22ZM4,16H18.85L20,17.13V4H4V16Z"/></svg></div><div class="share"><svg viewBox="0 0 24 24" height="24" width="24" fill="black"><path d="M3,20V4l19,8L3,20Zm2-3 11.85-5L5,7v3.5L11,12 5,13.5V17Z"/></svg></div><div class="save"><svg viewBox="0 0 24 24" height="24" width="24" fill="black"><path d="M5,21V5q0-.83.59-1.41T7,3H17q.82 0 1.41.59T19,5V21l-7-3-7,3Zm2-3.05 5-2.15 5,2.15V5H7v12.95Z"/></svg></div></div><div class="post-details"><p class="likes">0 likes</p><p class="caption"><strong>Your profile</strong> ' + escapeText(savedPost.caption) + '</p><p class="comments" data-base-count="0">View all 0 comments</p><p class="time">JUST NOW</p></div>';
        feed.prepend(post);
    });
}

// Start the page and connect the existing icons.
loadCreatedPosts();
loadSavedState();

feed.addEventListener('click', function (event) {
    const post = event.target.closest('.post');
    if (!post) return;

    if (event.target.closest('.like')) toggleLike(post);
    if (event.target.closest('.comment') || event.target.closest('.comments')) openComments(post);
    if (event.target.closest('.share')) sharePost(post);
    if (event.target.closest('.save')) toggleSave(post);
    if (event.target.closest('.post-header svg')) openPostMenu(post);
});

feed.addEventListener('dblclick', function (event) {
    const image = event.target.closest('.post-image');
    if (!image) return;
    const post = image.closest('.post');
    if (!post.querySelector('.like').classList.contains('liked')) toggleLike(post);
    showBigHeart(post);
});

feed.addEventListener('submit', function (event) {
    if (!event.target.classList.contains('comment-form')) return;
    event.preventDefault();
    const post = event.target.closest('.post');
    const input = event.target.querySelector('input');
    const text = input.value.trim();
    if (!text) return;

    if (!commentsByPost[getPostId(post)]) commentsByPost[getPostId(post)] = [];
    commentsByPost[getPostId(post)].push(text);
    input.value = '';
    updateComments(post);
    updateCommentCount(post);
    saveData();
});

stories.forEach(function (story, index) {
    story.addEventListener('click', function () { showStory(index); });
});

plusButton.addEventListener('click', openCreatePost);
heartButton.addEventListener('click', openNotifications);

footerIcons.forEach(function (icon, index) {
    icon.addEventListener('click', function () {
        if (index === 0) window.scrollTo({ top: 0, behavior: 'smooth' });
        if (index === 1) showDemoPopup('Reels', 'Reels demo is coming soon.');
        if (index === 2) showDemoPopup('Messages', 'Your messages will appear here.');
        if (index === 3) openSearch();
        if (index === 4) openProfile();
    });
});
