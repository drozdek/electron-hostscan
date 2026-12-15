"use strict";
const net = require("net");
const dns = require("dns");
const util = require("util");

class HostScanner {}

// DOM must be ready
function initApp() {
  const ERROR = {};
  const msgElement = document.getElementById("msg");
  const scanResultElement = document.getElementById("scan-result");
  const scanResultFailedElement = document.getElementById("scan-result-failed");
  const ipAddrElement = document.getElementById("ip_addr");
  let results = [];

  const submitButton = document.getElementById("submit");

  if (!submitButton) {
    console.error("Submit button not found");
    return;
  }

  submitButton.addEventListener("click", (e) => {
    e.preventDefault();
    scanResultElement.textContent = "";
    scanResultFailedElement.textContent = "";
    const inputValue = ipAddrElement.value.trim();

    if (inputValue && checkAddr(inputValue)) {
      scanHost();
    }
  });

  /**
   * @method getIP - transforms url into its IP equivalent
   *
   * @param {string} url
   * @returns {string}
   */
  const getIP = (url) => {
    let ip = dns.lookup(url, (error, addresses, family) => {
      return addresses;
    });
    return ip;
  };

  /**
   * @method checkAddr - checks address/url
   *
   * @param {string} param
   * @returns {boolean|string}
   */
  const checkAddr = (param) => {
    if (typeof param === "undefined" || !getIP(param)) return false;
    else return true;
  };

  /**
   * @method scanHost - performs a host scan
   *
   */
  const scanHost = async () => {
    const host = String(ipAddrElement.value || "").trim();
    const MAX_PORT_NO = 65535;
    msgElement.textContent = `Resolving ${host}...`;

    try {
      const { address } = await util.promisify(dns.lookup)(host);

      msgElement.textContent = `Scanning ${address}...`;
      const ports = Array.from(
        { length: MAX_PORT_NO },
        (_, index) => index + 1,
      );
      let nextPort = 0;
      results = [];

      const checkPort = (port) =>
        new Promise((resolve) => {
          const socket = new net.Socket();
          const finish = (isOpen) => {
            socket.destroy();
            if (isOpen) {
              scanResultElement.classList.add("result_port-open");
              const br = document.createElement("br");
              const portText = document.createTextNode(`OPEN: ${port} `);
              scanResultElement.appendChild(portText);
              scanResultElement.appendChild(br);
              results.push(port);
            }
            resolve();
          };

          socket.setTimeout(100);
          socket.once("connect", () => finish(true));
          socket.once("timeout", () => finish(false));
          socket.once("error", () => finish(false));
          socket.connect(port, address);
        });

      const worker = async () => {
        while (nextPort < ports.length) {
          const port = ports[nextPort++];
          await checkPort(port);
        }
      };

      await Promise.all(Array.from({ length: 8 }, worker));
      msgElement.textContent = ` ${address} - ${results.length} results of the completed scan.`;
    } catch (error) {
      msgElement.textContent = `Unable to scan host: ${error.message}`;
    }
  };
}

// CHeck if DOM is fully loaded
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initApp);
} else {
  initApp();
}
