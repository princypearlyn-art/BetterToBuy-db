const mysql = require('mysql2');

const connection = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: '',
  database: 'BetterToBuy'
});

connection.connect((err) => {
  if (err) {
    const detail = err.message || err.code || 'Unknown MySQL connection error';
    console.error('MySQL connection failed:', detail);
    return;
  }

  console.log('MySQL Connected');
});

module.exports = {
  db: connection,
  dbPromise: connection.promise()
};