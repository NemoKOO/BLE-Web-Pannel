// Immediately Invoked Function Expression (IIFE) 
(function () 
{
// =====================================================================================================================
//  DOM Elements
// =====================================================================================================================
    const btnConnect                = document.getElementById('pnlThemtr.btnConnect');
    const btnDisConn                = document.getElementById('pnlThemtr.btnDisConn');
    const lblAmbT                   = document.getElementById('pnlThemtr.lblAmbT');
    const lblBattU                  = document.getElementById('pnlThemtr.lblBattU');
    const lblBleState               = document.getElementById('pnlThemtr.lblBleState');
    const lblByteRate               = document.getElementById('lblByteRate');
    const lblCrcErrCnt              = document.getElementById('lblCrcErrCnt');
    const lblFrameRxCnt             = document.getElementById('lblFrameRxCnt');
    const lblLostRate               = document.getElementById('lblLostRate');
    const lblMcuT                   = document.getElementById('pnlThemtr.lblMcuT');
    const lblTimestamp              = document.getElementById('lblTimestamp');
    const lblTotalRxCnt             = document.getElementById('lblTotalRxCnt');
    const tbxAmbT                   = document.getElementById('pnlThemtr.tbxAmbT');
    const tbxBattP                  = document.getElementById('pnlThemtr.tbxBattP');
    const tbxSplyU                  = document.getElementById('pnlThemtr.tbxSplyU');

// =====================================================================================================================
//  Configuration of Chart.js
// =====================================================================================================================
    const xValues = [];
    const yValues = [];
    const chartData =
    {
        labels                      : xValues,
        datasets                    :
        [{
            borderColor             : "rgba(27,138,148, 0.5)",
            cubicInterpolationMode  : 'monotone',
            data                    : yValues,
            fill                    : false,
          //label                   : "Ambient (°C)",
            lineTension             : 0.4,
            pointRadius             : 1
        }]
    };

    const chartConfig =
    {
        type                : 'line',
        data                : chartData,
        options             :
        {
            responsive      : true,
            legend          : {display: false, position: 'top'},
            title           :
            {
                display     : false,
                fontSize    : 16,
                text        : "Temperature",
            },
            scales:
            {
                xAxes:
                {
                    display : true,
                    title   : { display: false, text: 'Time'},
                    ticks   : { stepSize: 50 /* forces step size to be 50 units */ }
                },
                yAxes:
                {
                    display : true,
                    min     : -35,
                    max     :  75,
                    position: 'left',
                    ticks   : { stepSize: 15 /* forces step size to be 15 units */ },
                    title   : { display: true, text: '℃'},
                    type    : 'linear'
          //    },
          //    y1:
          //    {
          //        display : true,
          //        // grid line settings
          //        grid    : { drawOnChartArea: false, /* only want the grid lines for one axis to show up*/ },
          //        min     :   0,
          //        max     : 100,
          //        position: 'right',
          //        ticks   : { stepSize: 15 /* forces step size to be 15 units */ },
          //        title   : { display: true, text: '℃'},
          //        type    : 'linear'
                }
            }
        }
    };
  //const chartSnsrData             = new Chart(document.getElementById('Chart'), chartConfig);
    let   chartSnsrData             = null;



// =====================================================================================================================
//  Constants of Sensor Frame
// =====================================================================================================================
    const FRAME_HEADER_0            = 0x55;
    const FRAME_HEADER_1            = 0x0F;
    const FRAME_HEADER_LEN          = 2;
    const FRAME_PAYLOAD_LEN         = 10;
    const FRAME_CRC32_LEN           = 4;
    const FRAME_LEN                 = FRAME_HEADER_LEN + FRAME_PAYLOAD_LEN + FRAME_CRC32_LEN;
    const FRAME_CRC32_POLYNOMIAL    = 0x04C11DB7;

// =====================================================================================================================
//  BLE Device Specs
// =====================================================================================================================
    const ble =
    {
        device              : null,
        server              : null,
        characteristic      : null,
        namePrefix          : 'WLS',
        sUUID               : '0000ffe0-0000-1000-8000-00805f9b34fb',
        cUUID               : '0000ffe1-0000-1000-8000-00805f9b34fb',
        connected           : false,
        disconnectingByUser : false,            // Flag to indicate whether disconnecting request from the user
        rxBuffer            : new Uint8Array(0),// Receive  buffer for handling fragmentation or concatenation of
                                                // notification packet from BLE Notify
        sessionId           : 0,                // Invalidate old callbacks via increments when each connection
        byteRate            : 0,
        crcErrCnt           : 0,
        frameRxCnt          : 0,
        prevRxBytes         : 0,
        totalRxBytes        : 0,
        tmrTxTimeout        : null
    };

    console.clear();

// =====================================================================================================================
//                                                 canvas INIT / DESTROY                                               
// =====================================================================================================================
    function init(canvas) 
    {
        chartSnsrData = new Chart(canvas, chartConfig);
    }

    function destroy()
    {
        if (chartSnsrData) { chartSnsrData.destroy(); chartSnsrData = null; }   // 釋放共用 canvas
        if (ble.connected) disconnectDevice();
    }

    window.PannelModules           = window.PannelModules || {};
    window.PannelModules.pnlThemtr = { init, destroy };

// =====================================================================================================================
//                                            BUTTONS EVENT LISTENER
// =====================================================================================================================
    // Connect Button (search for BLE Devices only if BLE is available)
    btnConnect.addEventListener('click', (event) =>
    {
        // Check if BLE is available in your Browser
        if (!navigator.bluetooth)
        {
            console.log('[ WARN ] %cWeb Bluetooth API is not available in this browser!', 'background-color: yellow; font-size: larger;', ...args);
            lblBleState.innerHTML = "Web Bluetooth API is not available in this browser/device!";
        }
        else
        {
            console.log('[ INFO ] %cWeb Bluetooth API supported in this browser.', 'color: #24AF37;' );
            connectToDevice();
        }
    });

    // Disconnect Button
    btnDisConn.addEventListener('click', (event) => { disconnectDevice(); });

// =====================================================================================================================
//                                            OPERATIONAL FUNCTIONS
// =====================================================================================================================
    // Connect to BLE Device and Enable Notifications
    function connectToDevice()
    {
        //https://developer.mozilla.org/en-US/docs/Web/API/Bluetooth/requestDevice#filters
        console.log('[ INFO ] Connecting to Bluetooth Device ...');
        navigator.bluetooth.requestDevice({
          //filters: [{name: deviceName}],
            filters:
            [
            //{name      : ble.devName},
              {namePrefix: ble.namePrefix},
              {services: [0xffe0, 0xfff0]},
              {services: ["0000ffe0-0000-1000-8000-00805f9b34fb"]},
              {services: ["0000fff0-0000-1000-8000-00805f9b34fb"]},
            ],
            optionalServices: [ble.sUUID]
        })
        .then(device =>
        {
            ble.device = device;
            console.log(`[ INFO ] Selected Device: %c${ble.device.name}`, 'background-color: #1A3A8C; font-size: larger;');
            lblBleState.innerHTML   = `Connecting ${ble.device.name} ...`;
            lblBleState.style.color = "#FFD800";
          //device.addEventListener('gattservicedisconnected', onDisconnected);
            device.addEventListener('gattserverdisconnected', (event) =>
            {
                console.log(`[ WARN ] GATT Server OFFLINE: ${ble.device.name}`);
                finalizeBleDisconnect(ble.disconnectedByUser);
            });
            return device.gatt.connect();
        })
        .then(server =>
        {
            ble.server = server;
            console.log('[ INFO ] Connected to GATT Server');
            return ble.server.getPrimaryService(ble.sUUID);
        })
        .then(service =>
        {
            bleService = service;
            console.log(`[ INFO ] Service: %c${service.uuid}`, 'background-color: #1A3A8C;');
            return service.getCharacteristic(ble.cUUID);
        })
        .then(characteristic =>
        {
            console.log(`[ INFO ]   +-- RxCharacteristic: %c${characteristic.uuid}`, 'background-color: #1A3A8C;');
            if (!characteristic.properties.notify) throw new Error('Notify is not available!');

            ble.characteristic      = characteristic;
            ble.connected           = true;
            ble.crcErrCnt           = 0;
            ble.disconnectingByUser = false;
            ble.byteRate            = 0;
            ble.frameRxCnt          = 0;
            ble.prevRxBytes         = 0;
            ble.totalRxBytes        = 0;
            ble.rxBuffer            = new Uint8Array(0);
            ble.sessionId++; // Generate new ID for each connection
            ble.tmrByteRate         = setInterval(() =>
            {
                ble.byteRate    = (ble.totalRxBytes - ble.prevRxBytes) / 1000.0;
                ble.prevRxBytes = ble.totalRxBytes;
            }, 1000);;

            characteristic.addEventListener('characteristicvaluechanged', processNotifyCharacteristic);
            characteristic.startNotifications();
            console.log(`[ INFO ]   +---- %cSubscribed Notify`, 'color: #24AF37;');

            btnConnect.disabled     = true;
            btnDisConn.disabled     = false;
            lblBleState.innerHTML   = ble.device.name;
            lblBleState.style.color = "#24AF37";

            xValues.length = 0; // Clear the array with most efficient way
            yValues.length = 0; // Clear the array with most efficient way
            chartSnsrData.data.datasets.forEach(dataset => {dataset.data.pop();});
            chartSnsrData.update();

          //return characteristic.readValue();
        })
        .catch(error =>
        {
            console.log(`[ ERRO ] %c${error}`, 'color: red;');
        })
    }

    // Disconnect to BLE Device and Stop Notifications
    function disconnectDevice()
    {
        if (ble.disconnectingByUser)
        {
            console.log('[ WARN ] %cDisconnecting is in progress', 'color: yellow;');
            return;
        }

        console.log(`[ INFO ] Disconnecting Device: %c${ble.device.name}%c ...`, 'color: yellow;', '');

        // Immediately prevent to process data from subsequent Notify
        ble.disconnectingByUser = true;
        ble.connected           = false;
        ble.sessionId++;                             // Expired the current session
        ble.rxBuffer            = new Uint8Array(0); // Clear the receive buffer to avoid using stale data on next connection

        lblBleState.innerHTML   = `Disconnecting ${ble.device.name} ...`;
        lblBleState.style.color = "#FFD800";

        // Remove the callback of Notify to prevent it from being triggered later
        ble.characteristic.removeEventListener("characteristicvaluechanged", processNotifyCharacteristic);

        ble.characteristic.stopNotifications()
        .then(() =>
        {
            console.log('[ INFO ] Un-subscribed Notify');
            return ble.server.disconnect();
        })
        .then(() =>
        {
            if ( ble.device.gatt &&  ble.device.gatt.connected)
            {
                device.gatt.disconnect();
                console.log('[ INFO ] GATT Disconnected');
            }

            finalizeBleDisconnect(true);
        })
        .catch(error =>
        {
            console.log(`[ ERRO ] %cStopped Notifications: ${error}`, 'color: red;');
            finalizeBleDisconnect(true);
        });

        // Worst Case handling:
        // In certain situations, 'gattservicedisconnected' event may not trigger as expected
        setTimeout(() =>
        {
            if (ble.disconnectingByUser) finalizeBleDisconnect(true);
        }, 500);
    }

    function processNotifyCharacteristic(event)
    {
        const currentSessionId = ble.sessionId;

        // Ignore this notify since disconnecting request by user
        if (isBleSessionExpired(currentSessionId)) { console.log('[ WARN ] %cIGNORED NOTIFY : disconnectingByUser!', 'color: yellow;'); return; }

        // Receive bytes from Notification
        const recvData    = event.target.value;
        if (!recvData || 0 === recvData.byteLength){ console.log('[ WARN ] %cIGNORED NOTIFY : emptyRecvData!', 'color: yellow;');  return; }

        ble.totalRxBytes += recvData.byteLength;
      //console.log(`[ INFO ] recvData(offs, len) = (${recvData.byteOffset}, ${recvData.byteLength})`);

        const recvBytes  = new Uint8Array(recvData.buffer, recvData.byteOffset, recvData.byteLength);
        if (isBleSessionExpired(currentSessionId)) { console.log('[ WARN ] %cIGNORED NOTIFY : sessionExpired!', 'color: yellow;'); return; }
      //console.log('[ INFO ] Received Bytes:', bytesToHex(recvBytes));

        // Append bytes to 'ble.rxBuffer'
        const concatResult  = new Uint8Array(ble.rxBuffer.length + recvBytes.length);
        concatResult.set(ble.rxBuffer, 0);
        concatResult.set(recvBytes, ble.rxBuffer.length);
        ble.rxBuffer        = concatResult;

        // Parse byte-stream
        while (ble.rxBuffer.length >= FRAME_LEN && !isBleSessionExpired(currentSessionId))
        {
            // Searching Frame Header
            for (let i = 0; i <= ble.rxBuffer.length - FRAME_HEADER_LEN; i++)
            {
                // Frame Header is mismatched
                if ( ble.rxBuffer[i] != FRAME_HEADER_0 || ble.rxBuffer[i + 1] != FRAME_HEADER_1) continue;

                ble.rxBuffer = ble.rxBuffer.slice(i);       // Discard data before valid frame header
                if (ble.rxBuffer.length < FRAME_LEN) return;// Waiting for next package if insufficient data for one complete frame

                const frame = ble.rxBuffer.slice(0, FRAME_LEN);
                if (!checkCrc32(FRAME_CRC32_POLYNOMIAL, new Uint32Array(frame.buffer)))
                {
                    ble.rxBuffer = ble.rxBuffer.slice(2);   // Discard this frame header to re-searching valid frame header
                    console.log(`[ WARN ] %cCRC32 FAILED! => [ ${bytesToHex(frame)} ]`, 'color: yellow;');
                    ble.crcErrCnt++;
                    continue;
                }

                ble.frameRxCnt++;
                if ( isBleSessionExpired(currentSessionId) ) { console.log(`[ WARN ] %cIGNORED NOTIFY : sessionExpired!`, 'color: yellow;'); return; }

                ble.rxBuffer = ble.rxBuffer.slice(FRAME_LEN); // Remove the processed frame

                refreshElements(frame.slice(FRAME_HEADER_LEN, FRAME_HEADER_LEN + FRAME_PAYLOAD_LEN));
            }

            // If Frame header isn't found, reserve the last FRAME_HEADER_0 to avoid header bytes being split across packets
            ble.rxBuffer = (FRAME_HEADER_0 === ble.rxBuffer[ble.rxBuffer.length - 1])
                            ? ble.rxBuffer.slice(ble.rxBuffer.length - 1) : new Uint8Array(0);
        }
    }

    function isBleSessionExpired(sessionId)
    {
        return (sessionId !== ble.sessionId || ble.disconnectingByUser || !ble.connected);
    }

    function finalizeBleDisconnect(disconnectedByUser = false)
    {
        if (ble.characteristic)    ble.characteristic.removeEventListener("characteristicvaluechanged",
                                                                         processNotifyCharacteristic);
        if (ble.tmrByteRate)       { clearInterval(ble.tmrByteRate); ble.tmrByteRate = null; }

        ble.connected           = false;
        ble.disconnectingByUser = false;
      //ble.device              = null;
        ble.characteristic      = null;
        ble.rxBuffer            = new Uint8Array(0);// Flush received buffer
        ble.byteRate            = 0;
        ble.crcErrCnt           = 0;
        ble.frameRxCnt          = 0;
        ble.prevRxBytes         = 0;
        ble.totalRxBytes        = 0;
        ble.sessionId++;                            // Force session expired

        // Update UI Elements
        btnConnect.disabled     = false;
        btnDisConn.disabled     = true;


        if (disconnectedByUser)
        {
            lblBleState.innerHTML   = "DISCONNECTED";
            lblBleState.style.color = "#D13A30";
            console.log('[ INFO ] Finalized BLE disconnect');
        }
        else
        {
            lblBleState.innerHTML   = `${ble.device.name} OFFLINE`;
            lblBleState.style.color = "#D13A30";
            console.log('[ WARN ] %cBLE DEVICE OFFLINE!', 'color: yellow; font-size: larger;');
        }
        ble.device              = null;
        console.log('[ INFO ] Device Disconnected');
    }

    function refreshElements(payload)
    {
        const sensorData        = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);
        let   battP             = (sensorData.getUint16(0, true) >>> 6) * 1e-1;
        let   ambT              =  sensorData.getUint16(2, true)        * 1e-1;
        let   mcuT              =  sensorData.getUint16(4, true)        * 1e-1;
        let   splyU             =  sensorData.getUint16(6, true)        * 1e-3;
        let   battU             =  sensorData.getUint16(8, true)        * 1e-3;
      //console.log('[ INFO ] Payload:', bytesToHex(payload));

        lblAmbT.innerHTML       = `( ${(1.8*ambT+32).toFixed(1)} ℉ )`;
        lblBattU.innerHTML      = `( ${battU.toFixed(2)} V )`;
        lblByteRate.innerHTML   = ` ${ble.byteRate.toFixed(2)} KB/s `;
        lblCrcErrCnt.innerHTML  = `${ble.crcErrCnt}`;
        lblFrameRxCnt.innerHTML = `${ble.frameRxCnt}`;
        lblLostRate.innerHTML   = `${(100.0*ble.crcErrCnt/(ble.frameRxCnt+ble.crcErrCnt)).toFixed(2)}%`;
        lblMcuT.innerHTML       = `( ${mcuT.toFixed(1)} ℃ )`;
        lblTotalRxCnt.innerHTML = `${ble.frameRxCnt+ble.crcErrCnt}`;
        tbxAmbT.innerHTML       = `${ambT.toFixed(1)} ℃`;
        tbxAmbT.style.color     = (ambT > 40) ? COLOR_POOR : ((ambT < 18) ? COLOR_COLD : ((ambT > 29) ? COLOR_WARN : COLOR_GOOD));
        tbxBattP.innerHTML      = `${battP.toFixed(1)} %`;
        tbxBattP.style.color    = (battP > 20) ? COLOR_GOOD : COLOR_POOR;
        tbxSplyU.innerHTML      = `${splyU.toFixed(2)} V`;
        tbxSplyU.style.color    = (splyU > 2.9) ? COLOR_POOR : ((splyU < 2.7) ? COLOR_WARN : COLOR_GOOD);
        lblTimestamp.innerHTML  = getDateTime();


        xValues.push(ble.frameRxCnt);
        yValues.push(ambT);
        chartSnsrData.update();
    }
})();