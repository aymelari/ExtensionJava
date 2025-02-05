let db;

const request = indexedDB.open('wishlistDB', 1);

// Handle database upgrades
request.onupgradeneeded = (event) => {
  db = event.target.result;

  // Create an object store for products with an 'id' as the key path
  if (!db.objectStoreNames.contains('products')) {
    db.createObjectStore('products', { keyPath: 'id' });
  }
};

// Handle success
request.onsuccess = (event) => {
  db = event.target.result;
  console.log('Database opened successfully!');
};

// Handle errors
request.onerror = (event) => {
  console.error('Database error:', event.target.errorCode);
};
