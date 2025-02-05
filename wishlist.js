// Function to get query parameters from the URL
let authToken = localStorage.getItem('jwt');

function checkAuth() {
    if (!authToken) {
        alert('Please login first.');
        window.location.href = '/login.html'; // Redirect to login
        return false;
    }
    return true;
}

function getQueryParams() {
    const urlParams = new URLSearchParams(window.location.search);
    return {
        userId: urlParams.get('userId'),
        title: urlParams.get('title')
    };
}

// Fetch and display the wishlist products for the given user ID
async function fetchWishlist() {
    if (!checkAuth()) return;
    
    const { userId, title } = getQueryParams();
    document.getElementById('wishlistTitle').textContent = title || 'Wishlist';

    if (!userId) {
        alert('User ID is missing in the URL.');
        return;
    }

    try {
        console.log("USERID :",userId)
        const response = await fetch(`http://localhost:8081/api/wishList/get/${userId}`, {
           
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            }
        });
        
        if (!response.ok) {
            if (response.status === 401) {
                alert('Session expired. Please login again.');
                localStorage.removeItem('jwt');
                window.location.href = '/login.html';
                return;
            }
            throw new Error('Failed to fetch wishlist.');
        }

        const wishlist = await response.json();
        console.log('Fetched Wishlist:', wishlist);
        
        if (wishlist?.products?.length > 0) {
            window.wishlistProducts = wishlist.products;
             populateStoreFilter(wishlist.products);
            renderProducts(wishlist.products);
        } else {
            alert('No products found in this wishlist.');
        }
    } catch (error) {
        alert(error.message);
    }
}

// Render products into the wishlist container
function renderProducts(products) {
    const wishlistItemsContainer = document.getElementById('wishlistItems');
    wishlistItemsContainer.innerHTML = '';

    products.forEach(product => {
        const productItem = document.createElement('li');
        productItem.className = 'product-item';
        productItem.innerHTML = `
            <div class="product-box">
                <img src="${product.productURL}" alt="${product.productName}" width="100" />
                <h3>${product.productName}</h3>
                <p>Price: ${product.price} TL</p>
                <p>Store: ${product.storeName}</p>
               <p>
                Link: <a href="${product.link}" target="_blank" rel="noopener noreferrer">See in Store</a>
                </p>
                <button class="delete-btn" data-product-id="${product.id}">Delete</button>
            </div>
        `;
        wishlistItemsContainer.appendChild(productItem);
    });
}

// Delete product handler
async function deleteProductFromWishlist(productId) {
    if (!checkAuth()) return;
    
    const { userId } = getQueryParams();
    
    try {
        const response = await fetch(`http://localhost:8081/api/wishList/${userId}/${productId}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            }
        });

        if (!response.ok) {
            if (response.status === 401) {
                localStorage.removeItem('jwt');
                window.location.href = '/login.html';
                return;
            }
            throw new Error(await response.text());
        }
        
        alert('Product deleted successfully!');
        fetchWishlist(); // Refresh the list
    } catch (error) {
        alert(`Delete failed: ${error.message}`);
    }
}

// Event listeners
document.getElementById('wishlistItems').addEventListener('click', async event => {
    if (event.target.classList.contains('delete-btn')) {
        const productId = event.target.dataset.productId;
        if (productId && confirm('Are you sure you want to delete this item?')) {
            await deleteProductFromWishlist(productId);
        }
    }
});

// Rest of the code (populateStoreFilter, filter handlers) remains the same...
// Add authorization check to remaining functions as needed

// Initialize when page loads
document.addEventListener('DOMContentLoaded', () => {
    if (!checkAuth()) return;
    fetchWishlist();
});


// Populate the store filter dropdown
function populateStoreFilter(products) {
    const storeFilter = document.getElementById('storeFilter');
    
    // Get unique store names
    const storeNames = [...new Set(products.map(product => product.storeName))];
    
    // Clear existing options except the default
    storeFilter.innerHTML = '<option value="">All Stores</option>';
    
    // Add new options
    storeNames.forEach(storeName => {
        const option = document.createElement('option');
        option.value = storeName;
        option.textContent = storeName;
        storeFilter.appendChild(option);
    });
}

// Filter products by store
function filterProductsByStore(storeName) {
    if (!storeName) {
        renderProducts(window.wishlistProducts);
        return;
    }
    
    const filteredProducts = window.wishlistProducts.filter(
        product => product.storeName === storeName
    );
    
    renderProducts(filteredProducts);
}

// Price sorting functionality
function sortProductsByPrice(order = 'asc') {
    const sorted = [...window.wishlistProducts].sort((a, b) => {
        return order === 'asc' ? a.price - b.price : b.price - a.price;
    });
    
    renderProducts(sorted);
}

// Add these event listeners
document.getElementById('storeFilter').addEventListener('change', (event) => {
    filterProductsByStore(event.target.value);
});

document.getElementById('sortPriceAsc').addEventListener('click', () => {
    sortProductsByPrice('asc');
});

document.getElementById('sortPriceDesc').addEventListener('click', () => {
    sortProductsByPrice('desc');
});

// 
document.addEventListener('DOMContentLoaded', function () {
document.getElementById('filterButton').addEventListener('click', function() {
    const filterProductsSection = document.getElementById('filterProducts');
    if (filterProductsSection.style.display === 'none' || filterProductsSection.style.display === '') {
      filterProductsSection.style.display = 'block';
    } else {
      filterProductsSection.style.display = 'none';
    }
  });
});

// Add this to your fetchWishlist function (uncomment it)
// if (wishlist?.products?.length > 0) {
//     window.wishlistProducts = wishlist.products;
//     populateStoreFilter(wishlist.products);  // Uncomment this line
//     renderProducts(wishlist.products);
// }
