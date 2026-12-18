const express = require('express');
const router = express.Router();

router.get('/', (req, res) => {
  res.status(200).render('home', {
    title: 'Home — University Course Platform'
  });
});

router.get('/about', (req, res) => {
  res.status(200).render('about', {
    title: 'About — Variant 10'
  });
});

module.exports = router;
