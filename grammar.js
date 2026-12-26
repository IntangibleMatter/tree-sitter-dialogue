/**
 * @file Nathan Hoad's Dialogue Manager language
 * @author IntangibleMatter
 * @license MIT
 */

/// <reference types="tree-sitter-cli/dsl" />
// @ts-check

module.exports = grammar({
  name: "dialogue",

  externals: ($) => [$.indent, $.dedent, $.err_recovery_mode],
  // extras: ($) => [$.newline],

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
        $._named_dialogue_line,
        //$._unnamed_dialogue_line,
        //),
      ),

    _named_dialogue_line: ($) =>
      seq(
        alias(/\w+?:/, "name"),
        alias($.line_formatted_text, "line"),
        prec(100, $.newline),
      ),

    line_formatted_text: ($) =>
      seq(
        repeat1(
          seq(
            // this feels like it's fundamentally broken but it works so okay
            token.immediate(/[^\r\n]/),
            choice(
              $.text,
              $.bbcode_tag,
              $.dialogue_tag,
              prec.left(2, $.inline_random_choice),
            ),
          ),
        ),
        optional($.translation_id_tag),
      ),

    // Text chunks for a line: any chars stopping at control markers
    text: (_) => token(/[^\[\]\r\n\\]+/),

    inline_random_choice: ($) =>
      seq("[[", sep1(repeat1(choice($.text, $.bbcode_tag)), "|"), "]]"),

    dialogue_choice: ($) =>
      // I don't know if left associativity is the right thing to do here but it works. so.
      prec.left(
        1,
        repeat1(
          seq(
            $.dialogue_choice_line,
            $.newline,
            $.indent,
            repeat1($._statement),
            $.dedent,
          ),
        ),
      ),

    dialogue_choice_line: ($) => seq("-", repeat1(/[\w]+/)),
    // seq("-", repeat1(choice($.text, $.bbcode_tag)), $.newline),

    // tag types
    bbcode_tag: ($) => seq("[", $.bbcode_tag_contents, "]"),

    bbcode_tag_contents: ($) =>
      choice(
        seq(optional("/"), /\w+/),
        seq(/\w+/, "=", $.bbcode_tag_value),
        seq(/\w+/, repeat1(seq(/\s+/, /\w+/, "=", $.bbcode_tag_value))),
      ),

    //TODO: make this actually have what values can be put in there
    bbcode_tag_value: ($) => choice(/\d+/, /\w+/),

    dialogue_tag: ($) => seq("[", trailCommaSep1($.dialogue_tag_contents), "]"),

    dialogue_tag_contents: ($) =>
      choice(/#\w+/, seq(/#\w+/, "=", $.bbcode_tag_value)),

    translation_id_tag: ($) =>
      seq("[", "ID:", alias(/[\w\d\_\-]+/, "translation_id"), "]"),

    _set: ($) => seq("set", $.identifier, "=", /.+?\n/),
    // TODO: make this actually handle mutations properly
    _dollar_mutation: ($) => seq("$>", /.+?\n/),

    mutation: ($) => choice($._set, $._dollar_mutation),

    _statement: ($) =>
      choice($.title, $.dialogue_line, $.jump, $.mutation, $.dialogue_choice),
  },
});

// shamelessly stolen from the GDScript tree-sitter parser

function sep1(rule, separator) {
  return seq(rule, repeat(seq(separator, rule)));
}

function trailSep1(rule, sep) {
  return seq(sep1(rule, sep), optional(sep));
}

function commaSep1(rule) {
  return sep1(rule, ",");
}

function trailCommaSep1(rule) {
  return trailSep1(rule, ",");
}
