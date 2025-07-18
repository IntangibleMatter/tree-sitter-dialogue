/**
 * @file Nathan Hoad's Dialogue Manager language
 * @author IntangibleMatter
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: "dialogue",

  rules: {
    // TODO: add the actual grammar rules
    source_file: ($) => repeat($._statement),
    newline: ($) => "\n",
    identifier: ($) => /\w+/,
    //line: ($) => seq($.identifier, $.newline),
    _named_dialogue_line: ($) =>
      prec(
        10,
        seq(alias($.identifier, "name"), ":", alias(/.*/, "line"), $.newline),
      ),
    _unnamed_dialogue_line: ($) => seq(/.*/, $.newline),
    dialogue_line: ($) =>
      choice($._named_dialogue_line, $._unnamed_dialogue_line),
    _statement: ($) => choice($.dialogue_line),
  },
});
