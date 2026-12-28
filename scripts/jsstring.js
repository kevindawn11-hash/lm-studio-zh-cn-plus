/**
 * 正确的 JS 字符串解码/编码器
 * 单遍扫描，不会因替换顺序出错
 */

// 把 JS 源码里的字符串字面量内容（不含两端引号）解成真实文本
function decodeJsString(raw, quote) {
  let out = '';
  let i = 0;
  while (i < raw.length) {
    const ch = raw[i];
    if (ch !== '\\') { out += ch; i++; continue; }
    const nx = raw[i + 1];
    i += 2;
    switch (nx) {
      case 'n': out += '\n'; break;
      case 't': out += '\t'; break;
      case 'r': out += '\r'; break;
      case 'b': out += '\b'; break;
      case 'f': out += '\f'; break;
      case 'v': out += '\v'; break;
      case '0': out += '\0'; break;
      case '\\': out += '\\'; break;
      case "'": out += "'"; break;
      case '"': out += '"'; break;
      case '`': out += '`'; break;
      case '$': out += '$'; break;
      case 'u': {
        // \uXXXX 或 \u{XXXXXX}
        if (raw[i] === '{') {
          const close = raw.indexOf('}', i);
          out += String.fromCodePoint(parseInt(raw.substring(i + 1, close), 16));
          i = close + 1;
        } else {
          out += String.fromCharCode(parseInt(raw.substring(i, i + 4), 16));
          i += 4;
        }
        break;
      }
      case 'x': {
        out += String.fromCharCode(parseInt(raw.substring(i, i + 2), 16));
        i += 2;
        break;
      }
      case '\n': out += ''; break;   // 行接续
      case '\r': if (raw[i] === '\n') i++; break;
      default:
        // 未知转义：保留字符本身（JS 里 \q === q）
        out += nx;
    }
  }
  return out;
}

// 把真实文本编码成 JS 字符串字面量内容（不含两端引号）
function encodeJsString(text, quote) {
  let out = '';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const code = text.charCodeAt(i);
    if (ch === '\\') out += '\\\\';
    else if (ch === quote) out += '\\' + quote;
    else if (ch === '\n') out += '\\n';
    else if (ch === '\r') out += '\\r';
    else if (ch === '\t') out += '\\t';
    else if (code === 0x2028) out += '\\u2028';
    else if (code === 0x2029) out += '\\u2029';
    else if (code < 0x20) out += '\\u' + code.toString(16).padStart(4, '0');
    else out += ch;
  }
  return out;
}

module.exports = { decodeJsString, encodeJsString };
