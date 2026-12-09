# Crystal Model Calculator

In this simulator, crystals are modeled using [this equivalent circuit](../../index.html?ctz=CQAgjCCsCmC0YTAJgHQAZJqWgzADmSQBYw8BOSKS6tAKAGMRi0nIA2JvPVjlslMgHYkcMERBp0aMLQA2nbknYgcODkt4SpSiQyZEWSYirzij4wyjxtBZO-Yd28oiJLTTaAJxVqeJs8osbChEtADu-kzG+AG84fqGxsx+dBHJ5uCC6sapkRlERIo5tEA).

To change the crystal parameters, you need to know the values of all these components. You can use the values below as a starting point to get a crystal with a desired frequency.

<p><label>Parallel Capacitor, F: <input id="cp" value="29p"></label></p>
<p><label>Series Capacitor, F: <input id="cs" value="0.1p"></label></p>
<p><label>Inductor, H: <input id="L" value="2.5m"></label></p>
<p><label>Resistor, &ohm;: <input id="r" value="6.4"></label></p>
<output id="result" style="white-space: pre-line"></output>
<p><a id="example" target="_blank" rel="noopener">crystal with these parameters</a></p>

<script>
{
  function units(id) {
    const value = document.getElementById(id).value.trim();
    const scales = { m: 1e-3, u: 1e-6, n: 1e-9, p: 1e-12, f: 1e-15 };
    const scale = scales[value.slice(-1)];
    return scale === undefined ? Number(value) : scale * Number(value.slice(0, -1));
  }

  function calculate() {
    const cp = units('cp');
    const cs = units('cs');
    const inductance = units('L');
    const resistance = units('r');
    const series = 1 / (2 * Math.PI * Math.sqrt(inductance * cs));
    const parallel = 1 / (2 * Math.PI * Math.sqrt(inductance * (cp * cs) / (cp + cs)));
    const quality = 2 * Math.PI * parallel * inductance / resistance;
    document.getElementById('result').textContent = [
      'Series resonant frequency = ' + Math.round(series) + ' Hz',
      'Parallel resonant frequency = ' + Math.round(parallel) + ' Hz',
      'Q = ' + Math.round(quality),
    ].join('\n');

    const example = new URL(document.querySelector('main a').href);
    const model = [cp, cs, inductance, resistance].map(value => '0\\s' + value).join('\\s0 ');
    example.search = '';
    example.searchParams.set('cct',
      '$ 1 5e-11 12.050203812241895 55 5 50\n412 112 144 192 144 1 ' + model);
    document.getElementById('example').href = example.href;
  }

  document.querySelectorAll('input').forEach(input => input.addEventListener('input', calculate));
  calculate();
}
</script>
