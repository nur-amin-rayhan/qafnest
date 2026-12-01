module.exports = function stripGeneratorEvalLoader(source) {
  if (typeof source === "string" && source.includes('Function("return function*() {}")')) {
    return source.replace(/Function\("return function\*\(\) \{\}"\)\(\)/g, "false");
  }
  return source;
};
