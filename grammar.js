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
    title: ($) => prec(1, seq("~", $.identifier)),
    jump: ($) => seq(/=><?/, $.identifier),
    //line: ($) => seq($.identifier, $.newline),
    //_named_dialogue_line: ($) =>
    //  seq(alias(/\w+?:/, "name"), alias(/.*?\n/, "line")),
    _unnamed_dialogue_line: ($) => prec(-100, /.+?\n/),
    dialogue_line: ($) =>
      prec(
        -1,
        //choice(
        //$._named_dialogue_line,
        seq(alias(/\w+?:/, "name"), alias(/.*?\n/, "line")),
        //$._unnamed_dialogue_line,
        //),
      ),

    _set: ($) => seq("set", $.identifier, "=", /.+?\n/),

    mutation: ($) => choice($._set),

    _statement: ($) => choice($.title, $.dialogue_line, $.jump),
  },
});
