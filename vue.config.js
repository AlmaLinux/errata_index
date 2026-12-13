const path = require('path')
const webpack = require('webpack')

module.exports = {
  publicPath: '/',
  productionSourceMap: false,
  pluginOptions: {
    quasar: {
      importStrategy: 'kebab',
      rtlSupport: false
    }
  },
  transpileDependencies: [
    'quasar'
  ],
  configureWebpack: {
    plugins: [
      // See src/quasar-scroll-immediate.js. Quasar has no option for this delay.
      new webpack.NormalModuleReplacementPlugin(/[\\/]debounce(\.js)?$/, resource => {
        const issuer = resource.contextInfo.issuer || ''
        if (/[\\/]virtual-scroll[\\/]use-virtual-scroll\.js$/.test(issuer)) {
          resource.request = path.resolve(__dirname, 'src/quasar-scroll-immediate.js')
        }
      })
    ]
  }
}
