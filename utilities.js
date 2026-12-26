// =====================================================================================================================
//  Color Constants
// =====================================================================================================================
    const COLOR_POOR                = "#D13A30";
    const COLOR_COLD                = "#4DBEEE";
    const COLOR_WARN                = "#FDB120";
    const COLOR_GOOD                = "#77AC30";

// =================================================================================================================
//                                               HELPER FUNCTIONS
// =================================================================================================================
    function bytesToHex(bytes)
    {
        return Array.from(bytes).map(byte => byte.toString(16).padStart(2, "0").toUpperCase()).join(" ");
    }

    function u8ToHex(data)
    {
        return data.toString(16).toUpperCase().padStart(2, "0");
    }

    function u16ToHex(data)
    {
        return data.toString(16).toUpperCase().padStart(4, "0");
    }

    function u24ToHex(data)
    {
        return data.toString(16).toUpperCase().padStart(6, "0");
    }

    function u32ToHex(data)
    {
        return data.toString(16).toUpperCase().padStart(8, "0");
    }

    function calcChecksum(bytes)
    {
        if (bytes.length < 2) { console.log('[ WARN ] %c Too few bytes for checksum', 'color: yellow;'); return 0xFF; }
        let chk = bytes[0];
        for (let i = 1; i < bytes.length; chk += bytes[i++]);
        for(; chk>255; chk = ( (chk>>8) & 0xFF ) + (chk & 0xFF) ) ;

        return ( (~chk) & 0xFF );
    }

    function checkCrc32(poly, dwords)
    {
    //  https://www.lddgo.net/en/encrypt/crc
        let crc = 0xFFFFFFFF ^ dwords[0];

        for (let i = 0; i < dwords.length; crc ^= dwords[++i])
        {
            for (let j = 0; j < 32; j++) crc = (crc&0x80000000) ? poly ^ (crc << 1) : crc << 1; ;
        }

        return (0 === crc);
    }

    function getDateTime()
    {
        var currentdate = new Date();
        var day     = ("00" + currentdate.getDate()).slice(-2); // Convert day to string and slice
        var month   = ("00" + (currentdate.getMonth() + 1)).slice(-2);
        var year    = currentdate.getFullYear();
        var hours   = ("00" + currentdate.getHours()).slice(-2);
        var minutes = ("00" + currentdate.getMinutes()).slice(-2);
        var seconds = ("00" + currentdate.getSeconds()).slice(-2);

        var datetime = year + "/" + month + "/" + day + " at " + hours + ":" + minutes + ":" + seconds;

        return datetime;
    }

    function LOG_INFO(msg, ...args)
    {
        console.log(`[ INFO ] ${msg}`, ...args);
    }

    function LOG_WARN(msg, ...args)
    {
        console.log(`[ WARN ] %c${msg}`, "color: yellow;", ...args);
    }

    function LOG_ERROR(msg, ...args)
    {
        console.log(`[ ERRO ] %c${msg}`, "color: red;", ...args);
    }