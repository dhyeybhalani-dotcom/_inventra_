document.addEventListener('DOMContentLoaded', () => {
    
    // Get the target section we want to scroll to
    const targetSection = document.getElementById('features-section');
    
    // Get the interactive elements
    const exploreBtn = document.getElementById('explore-btn');
    const scrollArrow = document.getElementById('scroll-arrow');

    // Reusable smooth scroll function
    const smoothScrollToFeatures = (e) => {
        // Prevent default button behavior
        e.preventDefault(); 
        
        // Use the native scrollIntoView API
        targetSection.scrollIntoView({ 
            behavior: 'smooth',
            block: 'start' 
        });
    };

    // Attach click event listeners
    if(exploreBtn) {
        exploreBtn.addEventListener('click', smoothScrollToFeatures);
    }

    if(scrollArrow) {
        scrollArrow.addEventListener('click', smoothScrollToFeatures);
    }
});