const { contextBridge } = require("electron");

contextBridge.exposeInMainWorld("kayaERP", {
  appName: "Kaya Marbles ERP (Offline)"
});
