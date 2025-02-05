// Fetch and display all outfits for the user
let authToken = localStorage.getItem('jwt');

async function fetchAllOutfits(userId) {
    try {
        // Step 1: Fetch all outfits for the user
        const outfitsResponse = await fetch(`http://localhost:8081/api/outfit/get-all${userId}`, {
            headers: {
                'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json'
            }
        });
        if (!outfitsResponse.ok) {
            throw new Error('Failed to fetch outfits.');
        }
        const outfits = await outfitsResponse.json();
        console.log('Fetched Outfits:', outfits);

        const outfitContainer = document.getElementById('outfitPackages');
        outfitContainer.innerHTML = '';

        // Step 2: Process each outfit and fetch product details
        for (const outfit of outfits) {
            const productDetails = [];

            for (const productId of outfit.productIds) {
                try {
                    const productResponse = await fetch(`http://localhost:8081/api/wishList/${productId}`, {
                        headers: {
                            'Authorization': `Bearer ${authToken}`,
                            'Content-Type': 'application/json'}});

                    if (!productResponse.ok) {
                        throw new Error(`Failed to fetch product details for productId: ${productId}`);
                    }
                    const product = await productResponse.json();
                    productDetails.push(product);
                } catch (error) {
                    console.warn(`Error fetching product with ID ${productId}:`, error.message);
                    // Continue fetching the next product
                }
            }

            // Step 3: Create and display the outfit package
            const outfitElement = document.createElement('div');
            outfitElement.className = 'outfit-package';
            outfitElement.innerHTML = `
            <h3>${outfit.outfitName}</h3>
            <p class="total-price">Total Price: $${(Number(outfit.totalPrice) || 0).toFixed(2)}</p>
            <div class="product-list">
                ${productDetails
                    .map(
                        product => `
                        <div class="product-item">
                            <img src="${product.productURL}" alt="${product.productName}" width="100" />
                            <h4>${product.productName}</h4>
                            <p>Price: $${(Number(product.price) || 0).toFixed(2)}</p>
                        </div>
                    `
                    )
                    .join('')}
            </div>
            <button class="update-outfit-btn"  
              style="background-color: #E13576;
               padding: 12px 24px;
               font-size: 16px;
               border-radius: 4px;
               margin: 8px;
               transition: background-color 0.3s ease;" data-outfit-id="${outfit.id}"> Edit</button>
            <button class="delete-outfit-btn" style="background-color: #CFCFCF;
              padding: 12px 24px;
               font-size: 16px;
               border-radius: 4px;
               margin: 8px;
               transition: background-color 0.3s ease;"
             data-outfit-id="${outfit.id}">Delete Outfit</button>
        `;
            outfitContainer.appendChild(outfitElement);
        }

        // Add event listeners for delete buttons
        const deleteButtons = document.querySelectorAll('.delete-outfit-btn');
        deleteButtons.forEach(button => {
            button.addEventListener('click', async (event) => {
                const outfitId = event.target.dataset.outfitId;
                await deleteOutfit(userId, outfitId);
            });
        });

        const update = document.querySelectorAll('.update-outfit-btn');
        update.forEach(button => {
            button.addEventListener('click', async (event) => {
                const outfitId = event.target.dataset.outfitId;
                saveOutfitToLocalStorage(outfitId);
                window.location.href = '/update-outfit.html'; // Redirect to the update page
            });
        });
    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}


// Delete outfit by ID
async function deleteOutfit(userId, outfitPackId) {
    try {
        const response = await fetch(`http://localhost:8081/api/outfit/delete`, {
            method: 'DELETE',
            headers: {  'Authorization': `Bearer ${authToken}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                userId: parseInt(userId, 10),
                outfitPackId: parseInt(outfitPackId, 10),
            }),
        });

        if (!response.ok) {
            throw new Error('Failed to delete outfit.');
        }

        alert('Outfit deleted successfully!');
        fetchAllOutfits(userId); // Refresh the outfit list
    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}



// Add an event listener for all buttons with the "update-outfit-btn" class
function saveOutfitToLocalStorage(outfitId) {
    localStorage.setItem('selectedOutfitId', outfitId);
    console.log(`Outfit ID ${outfitId} saved to local storage.`);
}


// Call the function to fetch all outfits on page load
document.addEventListener('DOMContentLoaded', () => {
    const userId =localStorage.getItem('userId') ; // Replace with the actual user ID
    fetchAllOutfits(userId);
});



// ------------------------------------------------------------------------------------

