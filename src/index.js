const path = require('path')
const fs = require('fs')
const childProcess = require('child_process')


const child = childProcess.spawn('/home/hafeok/projects/Azure-Architecture-MCP/src/bin/Debug/net9.0/MCP-server', args, {
    stdio: 'inherit',
    shell: false
})