const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');
const App = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../js/items.js'), 'utf8'), {
  App, window: { App }, document: { getElementById: () => null }, Date
});
const stock = App.Items;
const today = stock.calendarDay(new Date(2027, 2, 28, 0, 5));
const item = (...dates) => ({ expirations: dates.map(date => ({ date })) });

test('calendar term groups handle DST, invalid dates and the inclusive 7-day horizon', () => {
  assert.equal(today, stock.calendarDay('2027-03-28'));
  assert.equal(stock.deadlineGroup(item('2027-03-27'), today), 'past');
  assert.equal(stock.deadlineGroup(item('2027-03-28'), today), 'soon');
  assert.equal(stock.deadlineGroup(item('2027-04-04'), today), 'soon');
  assert.equal(stock.deadlineGroup(item('2027-04-05'), today), 'later');
  assert.equal(stock.deadlineGroup(item('2027-02-31', ''), today), 'undated');
  assert.equal(stock.deadlineGroup(item('2027-04-01', '2027-03-26'), today), 'past');
});

test('deadline filtering combines with category and sorts items without a date last', () => {
  stock.items = [
    { ...item('2027-04-01'), name: 'Sýr', category: 'mlecne' },
    { ...item(), name: 'Jogurt', category: 'mlecne' },
    { ...item('2027-03-30'), name: 'Šunka', category: 'maso' },
    { ...item('2027-03-31'), name: 'Mléko', category: 'mlecne' }
  ];
  stock.currentFilters = {category:'mlecne', location:'all', search:'', deadline:'all'};
  stock.currentSort = {field:'expiration', direction:'asc'};
  assert.equal(stock.getFilteredAndSorted().map(i => i.name).join('|'), 'Mléko|Sýr|Jogurt');
  stock.currentFilters.deadline = 'undated';
  assert.equal(stock.getFilteredAndSorted().map(i => i.name).join('|'), 'Jogurt');
});

test('application estimates remain identifiable in inventory', () => {
  const product = {expirations:[{date:'2030-01-01', aiPredicted:true}]};
  assert.match(stock.getExpirationStatus(product).text, /^Odhad ·/);
});
