// Immediately Invoked Function Expression (IIFE)
(function ()
{
// =====================================================================================================================
//  DOM Elements
// =====================================================================================================================
    const btnConnect                = document.getElementById('pnlWtrPmp.btnConnect');
    const btnDisConn                = document.getElementById('pnlWtrPmp.btnDisConn');
    const btnSetting                = document.getElementById('pnlWtrPmp.btnSetting');
    const lblBleState               = document.getElementById('pnlWtrPmp.lblBleState');
    const lblBuildVersion           = document.getElementById('pnlWtrPmp.lblBuildVersion');
    const lblByteRate               = document.getElementById('lblByteRate');
    const lblCPU                    = document.getElementById('pnlWtrPmp.lblCPU');
    const lblCrcErrCnt              = document.getElementById('lblCrcErrCnt');
    const lblDevPN                  = document.getElementById('pnlWtrPmp.lblDevPN');
    const lblDevSN                  = document.getElementById('pnlWtrPmp.lblDevSN');
  //const lblDryThrd                = document.getElementById('pnlWtrPmp.lblDryThrd');
    const lblFrameRxCnt             = document.getElementById('lblFrameRxCnt');
    const lblHalVersion             = document.getElementById('pnlWtrPmp.lblHalVersion');
    const lblLostRate               = document.getElementById('lblLostRate');
    const lblMcuT                   = document.getElementById('pnlWtrPmp.lblMcuT');
    const lblMstr                   = document.getElementById('pnlWtrPmp.lblMstr');
  //const lblWetThrd                = document.getElementById('pnlWtrPmp.lblWetThrd');
    const lblMotI                   = document.getElementById('pnlWtrPmp.lblMotI');
    const lblRtosVersion            = document.getElementById('pnlWtrPmp.lblRtosVersion');
    const lblSettingState           = document.getElementById('pnlWtrPmp.lblSettingState');
    const lblTimestamp              = document.getElementById('lblTimestamp');
    const lblTotalRxCnt             = document.getElementById('lblTotalRxCnt');
    const nudSnsrCalibLower         = document.getElementById('pnlWtrPmp.nudSnsrCalibLower');
    const nudSnsrCalibUpper         = document.getElementById('pnlWtrPmp.nudSnsrCalibUpper');
    const tbxMotI                   = document.getElementById('pnlWtrPmp.tbxMotI');
    const tbxMstr                   = document.getElementById('pnlWtrPmp.tbxMstr');
    const tbxSplyU                  = document.getElementById('pnlWtrPmp.tbxSplyU');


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
          //label                   : "Moisture (%)",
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
                text        : "Soil Moisture",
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
                    title   : { display: true, text: '%'},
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
    const FRAME_HEADER_0            = 0x00;
    const FRAME_HEADER_1            = 0x55;
    const FRAME_HEADER_LEN          = 2;

    const FRAME_ATTR_DIR_MASK       = 0x20;
    const FRAME_ATTR_LEN_MASK       = 0x1F;
    const FRAME_ATTR_PARITY_MASK    = 0xC0;
    const FRAME_ATTR_M2S            = 0x00;
    const FRAME_ATTR_S2M            = 0x20;
    const FRAME_ATTR_LEN            = 1;

    const FRAME_CMD_ID_MASK         = 0x7F;
    const FRAME_CMD_RESP_MASK       = 0x80;
    const FRAME_CMD_ID_LEN          = 1;

    const FRAME_PAYLOAD_LEN         = 10;
    const FRAME_CMD_CKS_LEN         = 1;

    const FRAME_CRC32_POLYNOMIAL    = 0x04C11DB7;
    const FRAME_RESP_CRC32_LEN      = 4;

    const FRAME_PREAMBLE_LEN        = FRAME_HEADER_LEN + FRAME_ATTR_LEN;

// =====================================================================================================================
//  Constants of Frame Command
// =====================================================================================================================
    const FRAME_CMD_GET_FAULT       = 0x3C;
    const FRAME_CMD_GET_SENS_DATA   = 0x3A;
    const FRAME_CMD_GET_FW_INFO     = 0x3E;
    const FRAME_CMD_SET_MODE        = 0x14;
    const FRAME_CMD_SET_SENS_CALIB  = 0x12;

    const FRAME_RESP_LEN_SENS_DATA  =  8;
    const FRAME_RESP_LEN_FW_INFO    = 28;

// =====================================================================================================================
//  Constants of Parity Table
// =====================================================================================================================
    const frame_attr_parity_tbl     = new Uint8Array(
    [
      0x80, 0xC1, 0x42, 0x03, 0xC4, 0x85, 0x06, 0x47, // Frame ID : 0x00 ~ 0x07
      0x08, 0x49, 0xCA, 0x8B, 0x4C, 0x0D, 0x8E, 0xCF, // Frame ID : 0x08 ~ 0x0F
      0x50, 0x11, 0x92, 0xD3, 0x14, 0x55, 0xD6, 0x97, // Frame ID : 0x10 ~ 0x17
      0xD8, 0x99, 0x1A, 0x5B, 0x9C, 0xDD, 0x5E, 0x1F, // Frame ID : 0x18 ~ 0x1F
      0x20, 0x61, 0xE2, 0xA3, 0x64, 0x25, 0xA6, 0xE7, // Frame ID : 0x20 ~ 0x27
      0xA8, 0xE9, 0x6A, 0x2B, 0xEC, 0xAD, 0x2E, 0x6F, // Frame ID : 0x28 ~ 0x2F
      0xF0, 0xB1, 0x32, 0x73, 0xB4, 0xF5, 0x76, 0x37, // Frame ID : 0x30 ~ 0x37
      0x78, 0x39, 0xBA, 0xFB, 0x3C, 0x7D, 0xFE, 0xBF  // Frame ID : 0x38 ~ 0x3F
    ]);

// =====================================================================================================================
//  Constants of Frame Transmission Retry/Timeout
// =====================================================================================================================
    const FRAME_TX_TIMEOUT_MILLSECOND = 200;
    const FRAME_GET_SENS_DATA_PRERIOD = 200;
    const FRAME_TX_RETRY_MAX          = 3;

// =====================================================================================================================
//  Constants of CPU ID
// =====================================================================================================================
    const CPU_ID_MASK               = 0xFF0FFFF0;
    const CPU_rN_POS                = 20;
    const CPU_pN_POS                =  0;
    const ARM_CORTEX_M0             = 0x410CC200;
    const ARM_CORTEX_M0PLUS         = 0x410CC600;
    const ARM_CORTEX_M3             = 0x410FC230;
    const ARM_CORTEX_M4             = 0x410FC240;
    const ARM_CORTEX_M7             = 0x410FC270;
    const ARM_CORTEX_M23            = 0x410FD200;
    const ARM_CORTEX_M33            = 0x410FD210;
    const ARM_CORTEX_M35P           = 0x410FD310;
    const ARM_CORTEX_M55            = 0x410FD220;
    const ARM_CORTEX_M85            = 0x410FD230;
    const ARM_CORTEX_M52            = 0x630FD240;
    const ARM_CORTEX_M42            = 0x630FD250;

// =====================================================================================================================
//  BLE Device Specs
// =====================================================================================================================
    const ble =
    {
        device              : null,
        server              : null,
        rxCharacteristic    : null,
        txCharacteristic    : null,
        namePrefix          : 'WLS',
        sUUID               : '0000ffe0-0000-1000-8000-00805f9b34fb',
        cRxUUID             : '0000ffe1-0000-1000-8000-00805f9b34fb',
        cTxUUID             : '0000ffe2-0000-1000-8000-00805f9b34fb',
        connected           : false,
        disconnectingByUser : false,            // Flag to indicate whether disconnecting request from the user
        isReceivedPreamble  : false,            // Flag to indicate whether frame preamble is correctly received
        isSessionAcked      : false,            // Flag to indicate whether acknowledge received for each session
        procRxBytesThreshold: FRAME_PREAMBLE_LEN,
        rxBuffer            : new Uint8Array(0),// Receive  buffer for handling fragmentation or concatenation of
                                                // notification packet from BLE Notify
        txBuffer            : new Uint8Array(0),// Transmit buffer for command packet to BLE device
        sessionId           : 0,                // Invalidate old callbacks via increments when each connection
        byteRate            : 0,
        crcErrCnt           : 0,
        frameRxCnt          : 0,
        prevRxBytes         : 0,
        totalRxBytes        : 0,
        tmrByteRate         : null,
        tmrTxTimeout        : null,
        txRetryCnt          : 0
    };

// =====================================================================================================================
//  Sensor Calibration Data
// =====================================================================================================================
    const mstrSnsr   =
    {
        calibLower          : nudSnsrCalibLower.value,
        calibUpper          : nudSnsrCalibUpper.value,
        dryThrd             : nudSnsrCalibLower.value + ((nudSnsrCalibUpper.value - nudSnsrCalibLower.value)>>2),
        moistThrd           : nudSnsrCalibUpper.value - ((nudSnsrCalibUpper.value - nudSnsrCalibLower.value)>>2),
        sensRange           : nudSnsrCalibUpper.value - nudSnsrCalibLower.value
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
    window.PannelModules.pnlWtrPmp = { init, destroy };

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

    btnSetting.addEventListener('click', (event) =>
    {
        // TODO:
        let calibBytes = new Uint8Array(6);
        let calibData  = new DataView(calibBytes.buffer, calibBytes.byteOffset, calibBytes.byteLength);
        let calib      = ((nudSnsrCalibUpper.value<<12) | (nudSnsrCalibLower.value)) & 0x00FFFFFF;

        calibData.setUint16(0,   ( calib  & 0x0000FFFF)       , true);
        calibData.setUint8 (2, ( ( calib  & 0x00FF0000) >> 16), true);
        calibData.setUint16(3,  ((~calib) & 0x0000FFFF)       , true);
        calibData.setUint8 (5, (((~calib) & 0x00FF0000) >> 16), true);
      //console.log(`[ INFO ] Sensor Calibration: %c0x${u24ToHex(calib)}%c --> %c${bytesToHex(calibBytes)}`, 'color: yellow;', '', 'color: yellow;');

        sendCommad(FRAME_ATTR_M2S, FRAME_CMD_SET_SENS_CALIB, calibBytes);
      //sendCommad(FRAME_ATTR_S2M, FRAME_CMD_GET_SENS_DATA, FRAME_RESP_LEN_SENS_DATA);
        lblSettingState.innerHTML   = "Setting Calibration ...";
        lblSettingState.style.color = "#FFD800";
    });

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
            return service.getCharacteristic(ble.cRxUUID);
        })
        .then(characteristic =>
        {
            console.log(`[ INFO ]   +-- TxCharacteristic: %c${characteristic.uuid}`, 'background-color: #1A3A8C;');
            if (!characteristic.properties.notify) throw new Error('Notify is not available!');

            ble.rxCharacteristic    = characteristic;
            ble.connected           = true;
            ble.crcErrCnt           = 0;
            ble.disconnectingByUser = false;
            ble.isReceivedPreamble  = false;
            ble.isSessionAcked      = false;
            ble.procRxBytesThreshold= FRAME_PREAMBLE_LEN;
            ble.byteRate            = 0;
            ble.frameRxCnt          = 0;
            ble.prevRxBytes         = 0;
            ble.totalRxBytes        = 0;
            ble.rxBuffer            = new Uint8Array(0);
            ble.sessionId++; // Generate new ID for each connection
            ble.tmrByteRate       = setInterval(() =>
            {
                ble.byteRate    = (ble.totalRxBytes - ble.prevRxBytes) / 1000.0;
                ble.prevRxBytes = ble.totalRxBytes;
            }, 1000);;

            characteristic.addEventListener('characteristicvaluechanged', processNotifyCharacteristic);
            characteristic.startNotifications();
            console.log(`[ INFO ]   +---- %cSubscribed Notify`, 'color: #24AF37;');

            btnConnect.disabled     = true;
            btnDisConn.disabled     = false;
            btnSetting.disabled     = false;
            lblBleState.innerHTML   = ble.device.name;
            lblBleState.style.color = "#24AF37";

            xValues.length = 0; // Clear the array with most efficient way
            yValues.length = 0; // Clear the array with most efficient way
            chartSnsrData.data.datasets.forEach(dataset => {dataset.data.pop();});
            chartSnsrData.update();

            return bleService.getCharacteristic(ble.cTxUUID);
          //return characteristic.readValue();
        })
        .then(characteristic =>
        {
            console.log(`[ INFO ]   +-- TxCharacteristic: %c${characteristic.uuid}`, 'background-color: #1A3A8C;');
            if (!characteristic.properties.write && !characteristic.properties.writeWithoutResponse)
            {
                throw new Error('Write is not available!');
            }
            ble.txCharacteristic    = characteristic;
            ble.txRetryCnt          = 0;
          //sendCommad(FRAME_ATTR_M2S, 0xFE, new Uint8Array(0));
            sendCommad(FRAME_ATTR_S2M, FRAME_CMD_GET_FW_INFO, FRAME_RESP_LEN_FW_INFO);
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
        ble.rxBuffer            = new Uint8Array(0); // Clear the receive  buffer to avoid using stale data on next connection
        ble.txBuffer            = new Uint8Array(0); // Clear the transmit buffer to avoid using stale data on next connection

        lblBleState.innerHTML   = `Disconnecting ${ble.device.name} ...`;
        lblBleState.style.color = "#FFD800";

        // Remove the callback of Notify to prevent it from being triggered later
        ble.rxCharacteristic.removeEventListener("characteristicvaluechanged", processNotifyCharacteristic);

        ble.rxCharacteristic.stopNotifications()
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

    function sendCommad(frm_dir, cmd, payload, retryTimout = FRAME_TX_TIMEOUT_MILLSECOND)
    {
        if (!ble.txCharacteristic) { console.log('[ WARN ] %cTxCharacteristic is unavailable!', 'color: yellow;'); return; }

        if (FRAME_ATTR_M2S == (frm_dir & FRAME_ATTR_DIR_MASK))
        {
            const len       = payload.length & FRAME_ATTR_LEN_MASK;
            ble.txBuffer    = new Uint8Array(FRAME_PREAMBLE_LEN + FRAME_CMD_ID_LEN + len + FRAME_CMD_CKS_LEN);
            ble.txBuffer[0] = FRAME_HEADER_0;
            ble.txBuffer[1] = FRAME_HEADER_1;
            ble.txBuffer[2] = frame_attr_parity_tbl[FRAME_ATTR_M2S | len];
            ble.txBuffer[3] = cmd & FRAME_CMD_ID_MASK;

            for (let i = 0; i < len; i++) ble.txBuffer[FRAME_PREAMBLE_LEN + FRAME_CMD_ID_LEN + i] = payload[i];

            const bytes = ble.txBuffer.slice(2, ble.txBuffer.length - FRAME_CMD_CKS_LEN);
            ble.txBuffer[ble.txBuffer.length -1] = calcChecksum(new Uint8Array(bytes.buffer));
          //console.log(`[ INFO ] FRAME_ATTR_M2S: %c${bytesToHex(ble.txBuffer)}`, 'color: yellow;');
        }
        else
        {
            const len       = payload & FRAME_ATTR_LEN_MASK;
            ble.txBuffer    = new Uint8Array(FRAME_PREAMBLE_LEN + FRAME_CMD_ID_LEN + FRAME_CMD_CKS_LEN);
            ble.txBuffer[0] = FRAME_HEADER_0;
            ble.txBuffer[1] = FRAME_HEADER_1;
            ble.txBuffer[2] = frame_attr_parity_tbl[FRAME_ATTR_S2M | len];
            ble.txBuffer[3] = cmd & FRAME_CMD_ID_MASK;

            const bytes = ble.txBuffer.slice(2, ble.txBuffer.length - FRAME_CMD_CKS_LEN);
          //console.log(`[ INFO ] FRAME_ATTR_S2M: %c${bytesToHex(bytes)}`, 'color: yellow;');
            ble.txBuffer[ble.txBuffer.length -1] = calcChecksum(new Uint8Array(bytes.buffer));
        }
        ble.txRetryCnt = 0;
        sendBytes(ble.txBuffer, retryTimout);
    }

    function sendBytes(txBuff, retryTimout = FRAME_TX_TIMEOUT_MILLSECOND)
    {
        ble.txCharacteristic.writeValueWithoutResponse(txBuff);

        if (ble.txRetryCnt > 0) console.log(`[ WARN ]     +-- %cTx Retry ${ble.txRetryCnt}%c: Command ${u8ToHex(ble.txBuffer[3])}`, 'color: yellow;', '');
      //else                    console.log(`[ INFO ] ==> Tx Frame: %c${bytesToHex(txBuff)}%c`, 'background-color: #1A3A8C; font-size: larger;', '');
        else                    console.log(`[ INFO ] ==> Tx Command: %c0x${u8ToHex(ble.txBuffer[3])}%c (retryTimout: %c${retryTimout}-ms%c)`,
                                           'background-color: #1A3A8C; font-size: larger;', '', 'color: yellow;', '');

        if (retryTimout > 0)
        {
          ble.tmrTxTimeout = setTimeout(() =>
          {
              if (++ble.txRetryCnt > FRAME_TX_RETRY_MAX)
              {
                //window.alert(`Tx Command (${u8ToHex(ble.txBuffer[3])}) Retry FAILED!`);
                console.log(`[ WARN ]     +-- %cTx Command (${u8ToHex(ble.txBuffer[3])}) Retry FAILED!`, 'color: yellow;', '');
              }
              else
              {
                  sendBytes(txBuff, retryTimout);
              }
          }, retryTimout);
        }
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
        while (ble.rxBuffer.length >= ble.procRxBytesThreshold && !isBleSessionExpired(currentSessionId))
        {
            // Searching Frame Header
            for (let i = 0; (i + ble.procRxBytesThreshold) <= ble.rxBuffer.length; i++)
            {
                // Frame Header is mismatched
                if (false == ble.isReceivedPreamble)
                {
                    if ( ble.rxBuffer[i] != FRAME_HEADER_0 || ble.rxBuffer[i + 1] != FRAME_HEADER_1) continue;
                    const frm_attr = ble.rxBuffer[i+2];
                    if (!checkParity(frm_attr) || (FRAME_ATTR_S2M != (frm_attr&FRAME_ATTR_DIR_MASK))) continue;

                    ble.isReceivedPreamble  = true;
                    ble.procRxBytesThreshold= (frm_attr & FRAME_ATTR_LEN_MASK) + FRAME_CMD_ID_LEN;
                    ble.rxBuffer            = ble.rxBuffer.slice(i);          // Discard data before valid frame header
                    if (ble.rxBuffer.length < ble.procRxBytesThreshold) return;// Waiting for next package if insufficient data for one complete frame
                }

                const frm_len = ble.procRxBytesThreshold + FRAME_PREAMBLE_LEN + FRAME_RESP_CRC32_LEN;
                const frame   = ble.rxBuffer.slice(0, frm_len);
                const frm_cmd = ble.txBuffer[3];
                const frm_resp= frame[3];
              //console.log(`[ INFO ] <== Rx Response %c0x${u8ToHex(frm_resp)}%c(${frm_len}-byte): %c${bytesToHex(frame)}`, 'background-color: #1A3A8C; font-size: larger;', '', 'background-color: #1A3A8C;');
                console.log(`[ INFO ] <== Rx Response %c0x${u8ToHex(frm_resp)}%c(${frm_len}-byte)`, 'background-color: #1A3A8C; font-size: larger;', '');
                if (!checkCrc32(FRAME_CRC32_POLYNOMIAL, new Uint32Array(frame.buffer)))
                {
                    ble.isReceivedPreamble  = false;
                    ble.procRxBytesThreshold= FRAME_PREAMBLE_LEN;
                    ble.rxBuffer            = ble.rxBuffer.slice(FRAME_PREAMBLE_LEN);   // Discard this frame preamble to re-searching valid frame header
                  //console.log(`[ WARN ]     +-- %cCRC32 FAILED! => %c[ ${bytesToHex(frame)} ]`, 'color: yellow;', 'color: default;');
                    console.log('[ WARN ]     +-- %cCRC32 FAILED!', 'color: yellow;');
                    ble.crcErrCnt++;
                    continue;
                }

                if (frm_resp == (frm_cmd | FRAME_CMD_RESP_MASK))
                {
                    console.log(`[ INFO ]     +-- %cRespond --> Command 0x${u8ToHex(frm_cmd)}`, 'color: #24AF37;');
                    if (ble.tmrTxTimeout) { clearTimeout(ble.tmrTxTimeout); ble.tmrTxTimeout = null; }

                    if ((FRAME_CMD_GET_FW_INFO == frm_cmd) && (false == ble.isSessionAcked))
                    {
                        ble.isSessionAcked = true;
                        console.log(`[ INFO ] %cSession ${currentSessionId} is ACKed!`, 'background-color:#24AF37; font-size: larger;', '');
                        setTimeout(() => { getSensData(currentSessionId); }, FRAME_GET_SENS_DATA_PRERIOD);
                    }
                }
                else
                {
                    console.log('[ INFO ]     +-- %cCRC32 PASSED!', 'color: #24AF37;');
                }

                ble.frameRxCnt++;
                ble.isReceivedPreamble  = false;
                ble.procRxBytesThreshold = FRAME_PREAMBLE_LEN;
                if ( isBleSessionExpired(currentSessionId) ) { console.log(`[ WARN ] %cIGNORED NOTIFY : sessionExpired!`, 'color: yellow;'); return; }

                ble.rxBuffer = ble.rxBuffer.slice(frm_len); // Remove the processed frame

                processResponseFrame(frm_resp, frame.slice(FRAME_PREAMBLE_LEN+FRAME_CMD_ID_LEN, (frm_len - FRAME_RESP_CRC32_LEN)));
              //refreshElements(frame.slice(FRAME_PREAMBLE_LEN, (frm_len - FRAME_CMD_ID_LEN - FRAME_CRC32_LEN)));
            }

            // If Frame header isn't found, reserve the last FRAME_HEADER_0 to avoid header bytes being split across packets
            ble.rxBuffer = (FRAME_HEADER_0 === ble.rxBuffer[ble.rxBuffer.length - 1])
                            ? ble.rxBuffer.slice(ble.rxBuffer.length - 1) : new Uint8Array(0);
        }
    }

    function getSensData(sessionId)
    {
        if ( isBleSessionExpired(sessionId) ) { console.log(`[ WARN ] %cIGNORED SENS_DATA : session ${sessionId} Expired!`, 'color: yellow;'); return; }

        sendCommad(FRAME_ATTR_S2M, FRAME_CMD_GET_SENS_DATA, FRAME_RESP_LEN_SENS_DATA, 100);

        setTimeout(() => { getSensData(sessionId); }, FRAME_GET_SENS_DATA_PRERIOD);
    }

    function isBleSessionExpired(sessionId)
    {
        return (sessionId !== ble.sessionId || ble.disconnectingByUser || !ble.connected);
    }

    function finalizeBleDisconnect(disconnectedByUser = false)
    {
        if (ble.rxCharacteristic)   ble.rxCharacteristic.removeEventListener("characteristicvaluechanged",
                                                                         processNotifyCharacteristic);
        if (ble.tmrByteRate )       { clearInterval(ble.tmrByteRate ); ble.tmrByteRate  = null; }
        if (ble.tmrTxTimeout)       { clearTimeout (ble.tmrTxTimeout); ble.tmrTxTimeout = null; }

        ble.connected           = false;
        ble.disconnectingByUser = false;
        ble.isReceivedPreamble  = false;
        ble.isSessionAcked      = false;
      //ble.device              = null;
        ble.rxCharacteristic    = null;
        ble.txCharacteristic    = null;
        ble.rxBuffer            = new Uint8Array(0);// Flush received buffer
        ble.txBuffer            = new Uint8Array(0);// Flush transmit buffer
        ble.procRxBytesThreshold= FRAME_PREAMBLE_LEN;
        ble.byteRate            = 0;
        ble.crcErrCnt           = 0;
        ble.frameRxCnt          = 0;
        ble.prevRxBytes         = 0;
        ble.totalRxBytes        = 0;
        ble.txRetryCnt          = 0;
        ble.sessionId++;                            // Force session expired

        // Update UI Elements
        btnConnect.disabled     = false;
        btnDisConn.disabled     = true;
        btnSetting.disabled     = true;
        lblCPU.innerHTML         = 'n./a.';
        lblDevSN.innerHTML       = 'n./a.';
        lblDevPN.innerHTML       = 'n./a.';
        lblBuildVersion.innerHTML= 'x.x.x';
        lblHalVersion.innerHTML  = 'x.x.x';
        lblRtosVersion.innerHTML = 'x.x.x';
        lblSettingState.innerHTML='';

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

    function processResponseFrame(resp, payload)
    {
        console.log(`[ INFO ]     +-- Process Response %c0x${u8ToHex(resp)}%c (${payload.length}-byte)`, 'background-color: #1A3A8C; font-size: larger;', '');
        if (FRAME_CMD_RESP_MASK != (resp & FRAME_CMD_RESP_MASK) ) return;

        switch (resp & FRAME_CMD_ID_MASK)
        {
            case FRAME_CMD_GET_FAULT        : break;
            case FRAME_CMD_GET_SENS_DATA    : refreshElements(payload); break;
            case FRAME_CMD_GET_FW_INFO      : refreshFwInfo(payload)  ; break;
            case FRAME_CMD_SET_MODE         : if (0x01 != payload[0]) { window.alert(`SET_MODE FAILED!`); } break;
            case FRAME_CMD_SET_SENS_CALIB   :
            {
                if (0x01 == payload[0])
                {
                    lblSettingState.innerHTML   = "Setting APPLIED!";
                    lblSettingState.style.color = "#24AF37";
                }
                else
                {
                    lblSettingState.innerHTML   = "Setting FAILED!";
                    lblSettingState.style.color = "#D13A30";
                }
                break;
            }
            default: break;
        }
    }

    function refreshFwInfo(payload)
    {
        const calibLower    = nudSnsrCalibLower.Value;
        const calibUpper    = nudSnsrCalibUpper.Value;

        const fwInfo        = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);

        const cpuID         =           fwInfo.getUint32( 0, true);
        const DevPn         =  u32ToHex(fwInfo.getUint32( 4, true));
        const DevSn         =  new Uint8Array(fwInfo.buffer, fwInfo.byteOffset + 8, 7);
        const DevWn         =  u8ToHex (fwInfo.getUint8 (15, true));
        const halVer        =           fwInfo.getUint8 (18, true) + "." +           fwInfo.getUint8 (17, true)  + "." +
                                        fwInfo.getUint8 (16, true);
        const rtosVer       =           fwInfo.getUint8 (21, true) + "." +           fwInfo.getUint8 (20, true)  + "." +
                                        fwInfo.getUint8 (19, true);
        const fwVer         =  u16ToHex(fwInfo.getUint16(23, true)>>>1) + "." +
                                       ((fwInfo.getUint16(22, true)>>>5) & 0x0F).toString() +
                                        (fwInfo.getUint8 (22, true)      & 0x1F).toString();
        mstrSnsr.calibLower =  fwInfo.getUint16 (25, true) & 0x0FFF;
        mstrSnsr.calibUpper = (fwInfo.getUint16 (26, true) & 0xFFF0) >>> 4;
        mstrSnsr.sensRange  =  mstrSnsr.calibUpper - mstrSnsr.calibLower;
        mstrSnsr.dryThrd    =  mstrSnsr.calibLower   + (mstrSnsr.sensRange >> 2);
        mstrSnsr.moistThrd  =  mstrSnsr.calibUpper - (mstrSnsr.sensRange >> 2);

        console.log(`[ INFO ] CPU ID: %c0x${(cpuID & CPU_ID_MASK).toString(16).toUpperCase().padStart(8, "0")}`, 'color: cyan;');
        switch (cpuID & CPU_ID_MASK)
        {
          //case ARM_CORTEX_M0     : lblCPU.innerHTML = ` CM0  ${cpuID & 0x0F}p${(cpuID>>>CPU_rN_POS) & 0x0F}`; break;
          //case ARM_CORTEX_M0PLUS : lblCPU.innerHTML = ` CM0+ ${cpuID & 0x0F}p${(cpuID>>>CPU_rN_POS) & 0x0F}`; break;
          //case ARM_CORTEX_M3     : lblCPU.innerHTML = ` CM3  ${cpuID & 0x0F}p${(cpuID>>>CPU_rN_POS) & 0x0F}`; break;
          //case ARM_CORTEX_M4     : lblCPU.innerHTML = ` CM4  ${cpuID & 0x0F}p${(cpuID>>>CPU_rN_POS) & 0x0F}`; break;
          //case ARM_CORTEX_M7     : lblCPU.innerHTML = ` CM7  ${cpuID & 0x0F}p${(cpuID>>>CPU_rN_POS) & 0x0F}`; break;
            case ARM_CORTEX_M0     : lblCPU.innerHTML = ` Cortex-M0 `; break;
            case ARM_CORTEX_M0PLUS : lblCPU.innerHTML = ` Cortex-M0+`; break;
            case ARM_CORTEX_M3     : lblCPU.innerHTML = ` Cortex-M3 `; break;
            case ARM_CORTEX_M4     : lblCPU.innerHTML = ` Cortex-M4 `; break;
            case ARM_CORTEX_M7     : lblCPU.innerHTML = ` Cortex-M7 `; break;

            default                : lblCPU.innerHTML = ` n./a. `; break;
        }

        lblDevSN.innerHTML          = String.fromCharCode(...DevSn)+ "/" + DevWn;
        lblDevPN.innerHTML          = DevPn ;
        lblBuildVersion.innerHTML   = fwVer;
        lblHalVersion.innerHTML     = halVer;
        lblRtosVersion.innerHTML    = rtosVer;
        lblSettingState.innerHTML   = `Calibation: [ ${mstrSnsr.calibLower}, ${mstrSnsr.calibUpper} ]`;
        lblSettingState.style.color = ((mstrSnsr.calibLower == nudSnsrCalibLower.value) &&
                                       (mstrSnsr.calibUpper == nudSnsrCalibUpper.value)) ? "#24AF37" : "#FFD800";

        console.log(`[ INFO ] Sensor Calibration: [ %c${mstrSnsr.calibLower}%c, %c${mstrSnsr.calibUpper}%c ] ]`,
                    'color: #4DBEEE;', '', 'color: #4DBEEE;', '');
    }

    function refreshElements(payload)
    {
        const sensorData        = new DataView(payload.buffer, payload.byteOffset, payload.byteLength);

        let   mcuT              =  (sensorData.getUint16(0, true) & 0x0FFF)   * 1e-1  ;
        let   workMode          =  (sensorData.getUint16(0, true) >>> 14  )           ;
        let   motI              =  (sensorData.getUint16(2, true) & 0x3FFF)   * 1e-1  ;
        let   waterShortage     =  (sensorData.getUint16(2, true) >>> 14  ) & 0x0001  ;
        let   pumpOverLoading   =  (sensorData.getUint16(2, true) >>> 15  ) & 0x0001  ;
        let   mstr              =  (sensorData.getUint16(4, true) & 0x0FFF)/* * 1e-3*/;
        let   soilOverDry       =  (sensorData.getUint16(4, true) >>> 14  ) & 0x0001  ;
        let   soilOverWet       =  (sensorData.getUint16(4, true) >>> 15  ) & 0x0001  ;
        let   splyU             =  (sensorData.getUint16(6, true) & 0x3FFF)   * 1e-3  ;
        let   splyUUnderVolt    =  (sensorData.getUint16(6, true) >>> 14  ) & 0x0001  ;
        let   splyUOverVolt     =  (sensorData.getUint16(6, true) >>> 15  ) & 0x0001  ;

        let   mstrCapacitance   = (100*(mstr/(4095-mstr))/(2*Math.PI*0.838));
        let   mstrPecent        = ((mstr - mstrSnsr.calibLower)*100/mstrSnsr.sensRange);
      //console.log('[ INFO ] Payload:', bytesToHex(payload));

        lblByteRate.innerHTML   = ` ${ble.byteRate.toFixed(2)} KB/s `;
        lblCrcErrCnt.innerHTML  = `${ble.crcErrCnt}`;
        lblFrameRxCnt.innerHTML = `${ble.frameRxCnt}`;
        lblLostRate.innerHTML   = `${(100.0*ble.crcErrCnt/(ble.frameRxCnt+ble.crcErrCnt)).toFixed(2)}%`;
        lblTotalRxCnt.innerHTML = `${ble.frameRxCnt+ble.crcErrCnt}`;

        lblMcuT.innerHTML       = `( ${mcuT.toFixed(1)} ℃ )`;
        lblMcuT.style.color     = (mcuT > 40) ? COLOR_POOR : ((mstr < 18) ? COLOR_COLD : ((mstr > 29) ? COLOR_WARN : COLOR_GOOD));
        lblMstr.innerHTML       = `${mstr} ( ${mstrCapacitance.toFixed(2)} pF )`;
        lblMotI.innerHTML       = `( ${motI.toFixed(2)} A )`;

        tbxMstr.innerHTML       = `${mstrPecent.toFixed(1)} %`;
        tbxMstr.style.color     = (mstr > mstrSnsr.moistThrd) ? COLOR_WARN : ((mstr < mstrSnsr.dryThrd) ? COLOR_POOR : COLOR_GOOD);
        tbxMotI.innerHTML       = `${motI.toFixed(2)} A`;
        tbxMotI.style.color     = (motI > 1.8) ? COLOR_POOR : ((motI < 0.6) ? COLOR_WARN : COLOR_GOOD);
        tbxSplyU.innerHTML      = `${splyU.toFixed(2)} V`;
        tbxSplyU.style.color    = (splyU > 2.9) ? COLOR_POOR : ((splyU < 2.7) ? COLOR_WARN : COLOR_GOOD);
        lblTimestamp.innerHTML  = getDateTime();

        xValues.push(ble.frameRxCnt);
        yValues.push(mstrPecent);
        chartSnsrData.update();
    }

// =====================================================================================================================
//                                               HELPER FUNCTIONS
// =====================================================================================================================
    function checkParity(frm_attr)
    {
        return (frm_attr == frame_attr_parity_tbl[frm_attr&(~FRAME_ATTR_PARITY_MASK)]);
    }
})();