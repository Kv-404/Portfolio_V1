
const cursor = document.createElement('div');
cursor.id = 'custom-cursor';
document.body.appendChild(cursor);

const cursorDot = document.createElement('div');
cursorDot.id = 'cursor-dot';
document.body.appendChild(cursorDot);

const mouse = { x: -100, y: -100 }; // Hide initially
const pos = { x: 0, y: 0 };
const speed = 0.1; // Lag factor

// Update mouse position
window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;

    // Immediate update for the dot
    cursorDot.style.transform = `translate3d(${mouse.x}px, ${mouse.y}px, 0)`;
});

// Animation loop for the trailing circle
function updateCursor() {
    const diffX = mouse.x - pos.x;
    const diffY = mouse.y - pos.y;

    pos.x += diffX * speed;
    pos.y += diffY * speed;

    cursor.style.transform = `translate3d(${pos.x}px, ${pos.y}px, 0)`;

    requestAnimationFrame(updateCursor);
}
updateCursor();

// Hover Effects
const hoverElements = document.querySelectorAll('a, button, .hover-trigger');

hoverElements.forEach(el => {
    el.addEventListener('mouseenter', () => {
        cursor.classList.add('hovered');
        cursorDot.classList.add('hovered');
    });

    el.addEventListener('mouseleave', () => {
        cursor.classList.remove('hovered');
        cursorDot.classList.remove('hovered');
    });
});

// Re-bind hover listeners for dynamic content if needed
window.addEventListener('mouseover', (e) => {
    if (e.target.closest('a') || e.target.closest('button') || e.target.closest('.hover-trigger')) {
        cursor.classList.add('hovered');
        cursorDot.classList.add('hovered');
    } else {
        cursor.classList.remove('hovered');
        cursorDot.classList.remove('hovered');
    }
});
