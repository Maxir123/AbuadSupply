const messaging = require('./messaging');
const accounts = require('./accounts');
const marketplace = require('./marketplace');
const advertising = require('./advertising');
const social = require('./social');
const directSelling = require('./direct-selling');
const affiliates = require('./affiliates');
const manufacturers = require('./manufacturers');
const admin = require('./admin');

const MODULES = [
  messaging,
  accounts,
  marketplace,
  advertising,
  social,
  directSelling,
  affiliates,
  manufacturers,
  admin,
];

function registerAllModules(app) {
  for (const mod of MODULES) {
    mod.registerRoutes(app);
  }
}

module.exports = {
  MODULES,
  registerAllModules,
};
