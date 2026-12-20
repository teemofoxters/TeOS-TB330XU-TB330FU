module.exports = {
  appId: 'com.teos.shell',
  productName: 'TeOS 1.0',
  directories: {
    output: 'dist'
  },
  files: [
    'electron/**/*',
    'package.json'
  ],
  linux: {
    executableName: 'teos-shell',
    category: 'System',
    target: [
      { target: 'dir', arch: ['arm64'] }
    ]
  }
};
