# Diode/LED Model Calculator

<p><label>Forward voltage: <input id="forward" value=".6"></label></p>
<p><label>Current at above voltage: <input id="current" value="18m"></label></p>
<p><label>Saturation current (reverse current): <input id="reverse" value="171n"></label></p>
<p><label>Model name: <input id="modelname" value="model"></label></p>
<p><output id="values"></output></p>

Series resistance: 0

<p><a id="example">link to example circuit</a></p>

<script>
{
  function convertValue(value) {
    const units = { p: 1e-12, n: 1e-9, u: 1e-6, m: 1e-3, k: 1e3, M: 1e6, g: 1e9 };
    const text = value.trim();
    const last = text.slice(-1);
    const multiplier = units[last === 'M' ? last : last.toLowerCase()];
    return multiplier === undefined ? Number(text) : Number(text.slice(0, -1)) * multiplier;
  }

  function calculate() {
    const forward = convertValue(document.getElementById('forward').value);
    const current = convertValue(document.getElementById('current').value);
    const reverse = convertValue(document.getElementById('reverse').value);
    const model = document.getElementById('modelname').value.replace(/\s+/g, '');
    const coefficient = (forward / Math.log(current / reverse + 1)) / 0.025865;
    document.getElementById('values').textContent = 'Emission coefficient: ' + coefficient;
    const example = new URL('https://www.falstad.com/circuit/circuitjs.html');
    example.searchParams.set('cct', [
      '$ 1 0.000005 10.20027730826997 50 5 50',
      '34 ' + model + ' 0 ' + reverse + ' 0 ' + coefficient + ' 0',
      'd 352 112 352 224 2 ' + model,
      'R 352 112 352 64 0 0 40 ' + forward + ' 0 0 0.5',
      'g 352 224 352 272 0', '',
    ].join('\n'));
    document.getElementById('example').href = example.href;
  }

  document.querySelectorAll('input').forEach(input => input.addEventListener('input', calculate));
  calculate();
}
</script>
