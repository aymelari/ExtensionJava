let authToken = localStorage.getItem('jwt');

function getQueryParams() {
    const urlParams = new URLSearchParams(window.location.search);
    return {
        title: urlParams.get('title'),
    };
}

// Fetch and display the wishlist products for the given user ID
async function fetchWishlist() {
    const { title } = getQueryParams();
    const userId =localStorage.getItem('userId');

    // document.getElementById('wishlistTitle').textContent = title || 'Wishlist';

    try {
        const response = await fetch(`http://localhost:8081/api/wishList/get/${userId}`, {
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            throw new Error('Failed to fetch wishlist.');
        }

        const wishlist = await response.json();
        console.log('Fetched Wishlist:', wishlist);

        if (wishlist && wishlist.products && Array.isArray(wishlist.products) && wishlist.products.length > 0) {
            const wishlistItemsContainer = document.getElementById('wishlistItems');
            wishlistItemsContainer.innerHTML = '';

            wishlist.products.forEach(product => {
                const productItem = document.createElement('li');
                productItem.innerHTML = `
                    <div>
                        <img src="${product.productURL}" alt="${product.productName}" width="100" />
                        <h3>${product.productName}</h3>
                        <p>Price: ${product.price}</p>
                        <label>
                            <input type="checkbox" data-id="${product.id}" data-url="${product.productURL}" data-name="${product.productName}" data-price="${product.price}" />
                            Select
                        </label>
                    </div>
                `;
                wishlistItemsContainer.appendChild(productItem);
            });
        } else {
            alert('No products found in this wishlist.');
        }
    } catch (error) {
        alert(error.message);
    }
}

// Add product to the outfit container
function addToOutfit(imageURL, productName) {
    const outfitContainer = document.getElementById('outfitContainer');

    const img = document.createElement('img');
    img.src = imageURL;
    img.alt = productName;
    img.title = productName;
    img.className = 'product-image';

    // Set initial width and height
    const initialWidth = 100;
    const initialHeight = 100;
    img.style.width = `${initialWidth}px`;
    img.style.height = `${initialHeight}px`;

    // Randomize initial position
    img.style.top = `${Math.random() * (outfitContainer.clientHeight - initialHeight)}px`;
    img.style.left = `${Math.random() * (outfitContainer.clientWidth - initialWidth)}px`;

    // Add draggable functionality
    img.draggable = true;
    img.addEventListener('dragstart', e => {
        e.dataTransfer.setData('text/plain', null);
        img.style.cursor = 'grabbing';
    });

    img.addEventListener('dragend', e => {
        const rect = outfitContainer.getBoundingClientRect();
        const x = e.clientX - rect.left - img.clientWidth / 2;
        const y = e.clientY - rect.top - img.clientHeight / 2;

        img.style.left = `${Math.max(0, Math.min(x, rect.width - img.clientWidth))}px`;
        img.style.top = `${Math.max(0, Math.min(y, rect.height - img.clientHeight))}px`;
        img.style.cursor = 'grab';
    });

    // Make the image resizable
    let isResizing = false;
    const resizeHandle = document.createElement('div');
    resizeHandle.style.position = 'absolute';
    resizeHandle.style.width = '10px';
    resizeHandle.style.height = '10px';
    resizeHandle.style.backgroundColor = 'red';
    resizeHandle.style.right = '0';
    resizeHandle.style.bottom = '0';
    resizeHandle.style.cursor = 'se-resize';

    // Resize logic
    resizeHandle.addEventListener('mousedown', (e) => {
        isResizing = true;
        e.preventDefault(); // Prevent text selection
    });

    document.addEventListener('mousemove', (e) => {
        if (isResizing) {
            const rect = img.getBoundingClientRect();
            const newWidth = e.clientX - rect.left;
            const newHeight = e.clientY - rect.top;

            if (newWidth > 50 && newHeight > 50) { // Prevent from shrinking too small
                img.style.width = `${newWidth}px`;
                img.style.height = `${newHeight}px`;
            }
        }
    });

    document.addEventListener('mouseup', () => {
        isResizing = false;
    });

    // Bring image to front when clicked
    img.addEventListener('click', () => {
        // Reset z-index for all images to prevent overlap
        const allImages = document.querySelectorAll('.product-image');
        allImages.forEach(image => {
            image.style.zIndex = '';
        });
        img.style.zIndex = 1000; // Bring clicked image to front
    });

    // Append the resize handle and the image
    img.appendChild(resizeHandle);
    outfitContainer.appendChild(img);
}

// Update the total price display
function updateTotalPrice() {
    const totalPriceElement = document.getElementById('totalPrice');
    let totalPrice = 0;

    document.querySelectorAll('#wishlistItems input[type="checkbox"]:checked').forEach(checkbox => {
        totalPrice += parseFloat(checkbox.dataset.price);
    });

    totalPriceElement.textContent = `Total Price: $${totalPrice.toFixed(2)}`;
}

// Add event listener for checkbox selection
document.getElementById('wishlistItems').addEventListener('change', event => {
    if (event.target.type === 'checkbox') {
        const { id, url, name, price } = event.target.dataset;

        if (event.target.checked) {
            addToOutfit(url, name);
        } else {
            // Remove the product from the outfit container
            const outfitContainer = document.getElementById('outfitContainer');
            const imgToRemove = Array.from(outfitContainer.children).find(img => img.title === name);
            if (imgToRemove) outfitContainer.removeChild(imgToRemove);
        }

        // Update the total price
        updateTotalPrice();
    }
});

document.addEventListener('DOMContentLoaded', () => {
    const saveButton = document.getElementById('saveOutfitButton');
    saveButton.addEventListener('click', saveOutfit);
    
    // Add total price display beside the outfit name input
    const totalPriceElement = document.createElement('span');
    totalPriceElement.id = 'totalPrice';
    totalPriceElement.style.marginLeft = '10px';
    totalPriceElement.textContent = 'Total Price: $0.00';
    
    const outfitNameContainer = document.getElementById('outfitNameContainer');
    outfitNameContainer.appendChild(totalPriceElement);


});

// Save the outfit
// Save the outfit
async function saveOutfit() {
    const outfitName = document.getElementById('outfitName').value.trim();
    const selectedProducts = [];
    let totalPrice = 0;

    // Gather selected product IDs and calculate total price
    document.querySelectorAll('#wishlistItems input[type="checkbox"]:checked').forEach(checkbox => {
        selectedProducts.push(parseInt(checkbox.dataset.id, 10));
        totalPrice += parseFloat(checkbox.dataset.price);
    });

    if (!outfitName) {
        alert('Please provide a name for the outfit.');
        return;
    }

    if (selectedProducts.length === 0) {
        alert('Please select at least one product to save the outfit.');
        return;
    }

    const userId = localStorage.getItem('userId'); // Constant user ID
    const requestBody = {
        outfitName,
        productIds: selectedProducts,
        userId,
        totalPrice: totalPrice.toFixed(2), // Add total price to the request
    };

    try {
        const response = await fetch('http://localhost:8081/api/outfit/create', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
               'Authorization': `Bearer ${authToken}`
                        
                
            },
            body: JSON.stringify(requestBody),
        });

        if (!response.ok) {
            throw new Error('Failed to save outfit.');
        }

        let result = null;
        const contentType = response.headers.get('Content-Type');
        if (contentType && contentType.includes('application/json')) {
            result = await response.json();
            console.log('Outfit Saved:', result);
        }

        alert('Outfit saved successfully!');

        // Reset selected checkboxes
        document.querySelectorAll('#wishlistItems input[type="checkbox"]:checked').forEach(checkbox => {
            checkbox.checked = false;
        });

        // Reset images in the outfit container
        const outfitContainer = document.getElementById('outfitContainer');
        while (outfitContainer.firstChild) {
            outfitContainer.removeChild(outfitContainer.firstChild);
        }

        // Clear the outfit name input field
        document.getElementById('outfitName').value = '';
        updateTotalPrice();

    } catch (error) {
        alert(error.message);
    }
}


// Call the fetchWishlist function when the page loads
document.addEventListener('DOMContentLoaded', fetchWishlist);
