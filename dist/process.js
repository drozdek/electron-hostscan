"use strict";
const net = require('net');
const app = require('electron');
const dns = require('dns');
const util = require('util');

$(() => {
    /**
     * HostScanner
     *
     * @constructor
     */
    function HostScanner() { }
    ;
    // obj ERROR to hold error responses
    let ERROR = {}, $msg = $('#msg'), $scanResult = $('#scan-result'), $scanResultFailed = $('#scan-result-failed'), $ipAddr = $('#ip_addr'), results = [];
    $('body').on('click', 'input[type=submit]', (e) => {
        $scanResult.empty();
        $scanResultFailed.empty();
        let _val = $('input[type=text]').val();
        if (checkAddr(_val)) {
            scanHost();
            return false;
        }
        else if (_val === '') {
            return;
        }
    });
    /**
     * @method getIP - transforms url into its IP equivalent
     *
     * @param {string} url
     * @returns {string}
     */
    let getIP = (url) => {
        let ip = dns.lookup(url, (error, addresses, family) => {
            return addresses;
        });
        return ip;
    };
    /**
     * @method checkAddr - checks address/url
     *
     * @param {string} param
     * @returns {boolelan|string}
     */
    let checkAddr = (param) => {
        if (typeof param === "undefined" || !getIP(param))
            return false;
        else
            return true;
    };
    /**
     * @method scanHost - performs a host scan
     *
     */
    let scanHost = async () => {
        const host = String($ipAddr.val() || '').trim();
        const MAX_PORT_NO = 65535;
        $msg.text(`Resolving ${host}...`);

        try {
            const { address } = await util.promisify(dns.lookup)(host);

            $msg.text(`Scanning ${address}...`);
            const ports = Array.from({ length: MAX_PORT_NO }, (_, index) => index + 1);
            let nextPort = 0;
            results = [];
            const checkPort = (port) => new Promise((resolve) => {
                const socket = new net.Socket();
                const finish = (isOpen) => {
                    socket.destroy();
                    if (isOpen) {
                        $scanResult.addClass('result_port-open').append(`OPEN: ${port} <br />`);
                        results.push(port);
                    }
                    resolve();
                };

                socket.setTimeout(100);
                socket.once('connect', () => finish(true));
                socket.once('timeout', () => finish(false));
                socket.once('error', () => finish(false));
                socket.connect(port, address);
            });
            const worker = async () => {
                while (nextPort < ports.length) {
                    const port = ports[nextPort++];
                    await checkPort(port);
                }
            };

            await Promise.all(Array.from({ length: 8 }, worker));
            $msg.text(` ${address} - ${results.length} results of the completed scan.`);
        }
        catch (error) {
            $msg.text(`Unable to scan host: ${error.message}`);
        }
    };
});
