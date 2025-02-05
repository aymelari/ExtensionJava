// Fetch and display the details of the outfit to be updated
let authToken = localStorage.getItem('jwt');


fetchWishlist();
const outfitId=getOutfitId();
console.log("got outfit id:", outfitId);

if (outfitId) {
    fetchAndFillOutfitDetails(outfitId);  // Call the function to fetch and display outfit details
} else {
    alert('Outfit ID not found in local storage.');
}
async function fetchAndFillOutfitDetails(outfitId) {
    try {
        const response = await fetch(`http://localhost:8081/api/outfit/get${outfitId}`, {
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            }
        });
        console.log("request sent");
        
        if (!response.ok) {
            throw new Error('Failed to fetch outfit details.');
        }
        const outfit = await response.json();

        // Pre-fill outfit name and total price
        document.getElementById('outfitName').value = outfit.outfitName || '';
        document.getElementById('totalPrice').textContent = `Total Price: $${(Number(outfit.totalPrice) || 0).toFixed(2)}`;
        // Pre-fill the selected products in the rectangle
        const outfitContainer = document.getElementById('outfitContainer');
        outfitContainer.innerHTML = ''; // Clear the container first

        for (const productId of outfit.productIds) {
            const productResponse = await fetch(`http://localhost:8081/api/wishList/${productId}`, {
                headers: {
                    'Authorization': `Bearer ${authToken}`,
                    'Content-Type': 'application/json'
                }
            });
            if (!productResponse.ok) {
                throw new Error(`Failed to fetch product details for productId: ${productId}`);
            }
            const product = await productResponse.json();

            addToOutfit(product.productURL, product.productName); // Add the product image to the rectangle
        }

        // Pre-select the checkboxes in the wishlist for this outfit
        document.querySelectorAll('#wishlistItems input[type="checkbox"]').forEach(checkbox => {
            if (outfit.productIds.includes(parseInt(checkbox.dataset.id, 10))) {
                checkbox.checked = true;
            }
        });
    } catch (error) {
        alert(error.message);
    }
}

// Save the updated outfit
async function saveUpdatedOutfit(outfitId) {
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
        alert('Please select at least one product to update the outfit.');
        return;
    }

    const userId = localStorage.getItem('userId'); // Constant user ID
    const requestBody = {
        outfitPackId: outfitId,
        outfitName,
        productIds: selectedProducts,
        userId,
        totalPrice: totalPrice.toFixed(2), // Add total price to the request
    };

    try {
        const response = await fetch('http://localhost:8081/api/outfit/edit', {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',           
                    'Authorization': `Bearer ${authToken}`
                 },
            body: JSON.stringify(requestBody),
        });

        if (!response.ok) {
            throw new Error('Failed to update outfit.');
        }

        alert('Outfit updated successfully!');
        window.location.href = 'outfit.html'; // Redirect to the outfits list
    } catch (error) {
        alert(error.message);
    }
}

// Add event listener for Save button

    // Retrieve outfitId from local storage

    function getOutfitId(){
    const outfitId = localStorage.getItem('selectedOutfitId');

    if (outfitId) {
      console.log('outfitId:',outfitId)
    } else {
        alert('No outfit ID found in local storage.');
    }
    return outfitId;
    }

// Utility function to add products to the outfit display
// function addToOutfit(productURL, productName) {
//     const outfitContainer = document.getElementById('outfitContainer');
//     const productElement = document.createElement('div');
//     productElement.className = 'product-item';
//     productElement.innerHTML = `
//         <img src="${productURL}" alt="${productName}" />
//         <span>${productName}</span>
//     `;
//     outfitContainer.appendChild(productElement);
// }
// //---------------------------------------------------------------------------------------

async function fetchWishlist() {
    //const { title } = getQueryParams();
    const userId = localStorage.getItem('userId');

    //document.getElementById('wishlistTitle').textContent = title || 'Wishlist';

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

//Add product to the outfit container
function addToOutfit(imageURL, productName) {
    const outfitContainer = document.getElementById('outfitContainer');
    if (!outfitContainer) {
        console.error('Outfit container not found.');
        return;
    }

    const img = document.createElement('img');
    img.src = imageURL;
    img.alt = productName;
    img.title = productName;
    img.className = 'product-image';

    // Randomize initial position within the container
    const containerRect = outfitContainer.getBoundingClientRect();
    const maxLeft = containerRect.width - 100; // Adjust to avoid overflow
    const maxTop = containerRect.height - 100; // Adjust to avoid overflow

    img.style.position = 'absolute';
    img.style.top = `${Math.random() * maxTop}px`;
    img.style.left = `${Math.random() * maxLeft}px`;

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

    outfitContainer.appendChild(img);
}
function updateTotalPrice() {
    const totalPriceElement = document.getElementById('totalPrice');
    let totalPrice = 0;

    document.querySelectorAll('#wishlistItems input[type="checkbox"]:checked').forEach(checkbox => {
        totalPrice += parseFloat(checkbox.dataset.price);
    });

    totalPriceElement.textContent = `Total Price: $${totalPrice.toFixed(2)}`;
}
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


document.getElementById('saveOutfitButton').addEventListener('click', () => {
    const outfitId = getOutfitId();
    if (outfitId) saveUpdatedOutfit(outfitId);
});