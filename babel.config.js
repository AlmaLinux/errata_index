module.exports = {
  presets: [
    // No core-js polyfills: the browsers targeted in package.json
    // (browserslist) natively support everything this application uses.
    ['@vue/cli-plugin-babel/preset', { useBuiltIns: false }]
  ]
}
