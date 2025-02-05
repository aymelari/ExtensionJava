const authToken = localStorage.getItem('jwt');
let userId;
chrome.storage.local.get(['userId'], function(result) {
  console.log('User ID retrieved:', result.userId);
  userId=result.userId;
});


console.log('Content script loaded');
window.addEventListener('load', () => {
  addWishlistUI(); // Ensure the DOM is fully loaded before injecting the button
});

// Wait until DOM is fully loaded
document.addEventListener('DOMContentLoaded', () => {
  addWishlistUI();
});

// Scrape product details
const getShadowDomImageSrc = (selector) => {
  const shadowHost = document.querySelector(selector);
  if (shadowHost && shadowHost.shadowRoot) {
    const imgElement = shadowHost.shadowRoot.querySelector('img#image'); // Adjust selector as necessary
    return imgElement ? imgElement.getAttribute('src') : null;
  }
  return null;
};

const scrapeProductDetails = () => {
  let productName = getElementText(
    '#titleProductCard',
   '.product-name.hidden[data-cy="name"]',
    'div.product-name.hidden[data-cy="name"]',
    'div._2rn4tqXP',
    'h1.pr-new-br',
    '.product-detail-info__header-name',
    '#titleProductCard',
    '.product-detail-info-layout__title',
    '.product-detail-info-layout__title.bds-typography-heading-xs',
    'h1#titleProductCard.title',
    'h1.ProductDetailLegacy_title__p5l85.texts_titleL__HgQ5x'
  );

  if (productName === '' || productName === 'Unknown') {
    console.log('Product name not found');
  } else {
    console.log('Product Name:', productName);
  }

  const productNameFromFirstSelector = document.querySelector('div._2rn4tqXP')?.textContent || '';
  if (!productName || productName === 'Unknown') {
    productName = productNameFromFirstSelector.split(' ').slice(0, 4).join(' ');
  }
  const priceText = getElementText(
    '#productCard > div > div > div.c-product-info--header > div.prices > div.price > span',
    'div.product-price[data-testid="DEFAULT"][data-cy="product-price"]#default',
    'div._1vkz0rqG span:first-child',
    '.pr-bx-nm.with-org-prc .prc-dsc',
    '.money-amount__main',
    '.number.hansolo',
    '.current-price-elem',
    'span[data-qa-anchor="productItemDiscount"].current-price-elem--discounted.current-price-elem',
    'span.number.hansolo',
    'span.SinglePrice_end__Hz2J7.texts_titleXL__eB3bD.SinglePrice_finalPrice__CGsuZ',
    'span.SinglePrice_end__Hz2J7.texts_titleXL__eB3bD'
  );
  
  // Properly clean and convert the price text
  const price = parseFloat(
    priceText
      .replace(/\./g, '') // Remove all thousands separators (periods)
      .replace(',', '.')  // Replace the decimal comma with a period
  );
  

 

  const productURL = 
    getElementSrc(
      '#image',
      '#ProductPageDesktop > div.product-multimedia > div.tall-outer-container > div > div.horizontal-translate-container > ul > li:nth-child(1) > img',
      'div._22_BWn2A img.lazy-image',
      '.product-image-container img',
      '.media-image__image',
      '#image',
      '[data-qa-anchor="pdpMainImage"]',
      'img[data-qa-anchor="pdpMainImage"].image-item',
      'img.ImageGrid_image__rNegV',
      'img#image',
      'lazy-image\\#7580305807_2_1_' // Escape the invalid ID
    ) || getShadowDomImageSrc('lazy-image');

  const storeName = extractStoreName(window.location.hostname);
  const webpageLink = window.location.href; 
  console.log({ productName, price, productURL, storeName ,webpageLink,userId});
  
  return {
    userId: userId,
    productName,
    price,
    productURL,
    storeName,
    link: webpageLink,
  };
};


// Helper to get text content from selectors
function getElementText(...selectors) {
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element) {
      return element.innerText.trim();
    }
  }
  return 'Unknown';
}

// Helper to get image src from selectors
function getElementSrc(...selectors) {
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element && element.src) {
      return element.src;
    }
  }
  return 'Unknown Image';
}

// Helper to extract store name from hostname
function extractStoreName(hostname) {
  const storeMappings = {
    'www.zara.com': 'ZARA',
    'www.bershka.com': 'Bershka',
    'www.pullandbear.com': 'Pull and Bear',
    'shop.mango.com':'Mango',
    'www.trendyol.com' : 'Trendyol',
    'www.temu.com':'Temu',
    'www.stradivarius.com' :'Stradivarius'
  };

  return storeMappings[hostname] || 'Unknown Store';
}

// Add Wishlist button to UI
const addWishlistUI = () => {
  const addButton = document.createElement('button');
  addButton.innerText = 'Add to Wishlist';
  addButton.style = `
  position: fixed;
  top: 60px;
  right: 20px;
  padding: 10px;
  background-color: #E13576;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  z-index: 10000;
  font-size: 16px;
`;
  document.body.appendChild(addButton);

  addButton.addEventListener('click', () => {
    const product = scrapeProductDetails();

    // Validate product data before sending
    if (
      product.productName === 'Unknown' ||
      isNaN(product.price) ||
      product.productURL === 'Unknown Image' ||
      product.storeName === 'Unknown Store'
    ) {
      alert('Failed to retrieve product details.');
      return;
    }

   
    fetch('http://localhost:8081/api/wishList/add', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(product),
    })
      .then((response) => {
        if (response.ok) {
          const contentType = response.headers.get("Content-Type");
          
          // Check if response has JSON body
          if (contentType && contentType.includes("application/json")) {
            return response.json().then((data) => {
              console.log('Product added to wishlist', data);
            });
          } else {
            console.log('Product added to wishlist (no response body)');
            return;
          }
        } else {
          return response.text().then((text) => {
            throw new Error(text || 'Unknown error');
          });
        }
      })
      .catch((error) => {
        console.error('Error sending product data:', error);
      });

  });
};
