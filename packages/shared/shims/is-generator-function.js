"use strict";

var toStr = Object.prototype.toString;
var fnToStr = Function.prototype.toString;
var isFnRegex = /^\s*(?:function)?\*/;
var hasToStringTag = typeof Symbol === "function" && typeof Symbol.toStringTag === "symbol";

module.exports = function isGeneratorFunction(fn) {
  if (typeof fn !== "function") return false;
  if (isFnRegex.test(fnToStr.call(fn))) return true;
  if (!hasToStringTag) {
    return toStr.call(fn) === "[object GeneratorFunction]";
  }
  return fn.constructor && fn.constructor.name === "GeneratorFunction";
};
