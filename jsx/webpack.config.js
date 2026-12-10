const path = require('path');

//
// where the bundle is written, and where the files split from it are fetched.
//
// content.js is the one script index.html loads, on every page. Code loaded
// with a dynamic import() -- the graph pages' 3D view and the three.js it draws
// with (#354) -- is written to files of its own beside it, fetched only when it
// is drawn, so a phone and the home page never download it.
//
// Note: those files are named by a hash of their contents rather than kept
//       under one name. A page still running an older content.js asks for the
//       files that build wrote, so a deploy keeps the old files beside the new
//       ones, and a name that changes with its contents can be cached for good.
//
// Note: publicPath is where content.js is served from, '/static/js/', so a
//       split file is asked for there whatever the page's address is -- under
//       /graph/retrieval/<day> a relative path would look for it under the
//       day.
//
const output = {
    filename: 'content.js',
    chunkFilename: '[name].[contenthash].js',
    path: path.resolve(__dirname, 'dist'),
    publicPath: '/static/js/',
};

module.exports = [{
  name: 'prod',
  entry: './content.jsx',
  module: {
    rules: [
      {
        test: /\.(tsx|ts|jsx|js)$/,
        exclude: /node_modules/,
        use: 'babel-loader'
      },
    ],
  },
  resolve: {
    extensions: ['.tsx', '.ts', '.js', '.jsx'],
  },
  output: output,
}, {
    name: 'dev',
    entry: './content.jsx',
    module: {
      rules: [
        {
          test: /\.(tsx|ts|jsx|js)$/,
          exclude: /node_modules/,
          use: 'babel-loader'
        },
      ],
    },
    resolve: {
      extensions: ['.tsx', '.ts', '.js', '.jsx'],
    },
    output: output,
    mode: 'development',
    devtool: 'source-map',
}];
