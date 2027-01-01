// Integración local de la edición de Aglarond, sobre la configuración original de Paul Sarando.
const path = require("path");
const HtmlWebpackPlugin = require("html-webpack-plugin");
const MiniCssExtractPlugin = require("mini-css-extract-plugin");
const base = require("./webpack.app.config");
module.exports = {
    ...base,
    // Public beta artifact: source maps can expose local development paths.
    devtool: false,
    entry: {
        almanaque: "./src/aglarond/index.tsx",
        original: "./src/aglarond/legacy-entry.tsx",
    },
    output: {
        path: path.resolve(__dirname, "build/aglarond"),
        clean: true,
        filename: "assets/[name].[contenthash:8].js",
        chunkFilename: "assets/[name].[contenthash:8].js",
        publicPath: "./",
    },
    module: {
        rules: [
            ...base.module.rules.map((rule) => {
                if (rule.test?.test("theme.css")) {
                    return {
                        ...rule,
                        use: rule.use.map((loader) =>
                            loader === MiniCssExtractPlugin.loader
                                ? { loader, options: { publicPath: "../" } }
                                : loader
                        ),
                    };
                }
                if (rule.test?.test("sample.ts")) {
                    return {
                        ...rule,
                        options: {
                            ...(rule.options || {}),
                            compilerOptions: {
                                ...((rule.options || {}).compilerOptions || {}),
                                module: "ESNext",
                                    moduleResolution: "Node",
                            },
                        },
                    };
                }
                return rule;
            }),
            {
                test: /\.(png|jpe?g|svg|ico|webp|gz)$/i,
                type: "asset/resource",
                generator: { filename: "assets/[name][ext]" },
            },
            { test: /\.md$/i, use: path.resolve(__dirname, "execution/markdown-public-loader.js") },
        ],
    },
    plugins: [
        new HtmlWebpackPlugin({
            template: "public/aglarond/index.html",
            filename: "index.html",
            chunks: ["almanaque"],
            scriptLoading: "defer",
        }),
        new HtmlWebpackPlugin({
            template: "public/aglarond/original.html",
            filename: "original.html",
            chunks: ["original"],
            scriptLoading: "defer",
        }),
        new MiniCssExtractPlugin({
            filename: "assets/[name].[contenthash:8].css",
        }),
    ],
};
