# MOSFET Beta

We use a parameter called "beta" to describe the behavior of a MOSFET. The default value is small (20m), which is appropriate for a signal MOSFET. To simulate a power MOSFET, use a larger value like 80.

In the saturation region, I<sub>ds</sub> = beta \* (V<sub>gs</sub> - V<sub>t</sub>)<sup>2</sup>/2.

This worksheet will calculate the value of beta for a particular MOSFET, given Rds(on).

<p><label>R<sub>DS</sub>(on) (&#x2126;) (use typical value): <input id="rds"></label></p>
<p><label>V<sub>GS</sub> where measured (V): <input id="vgs"></label></p>
<p><label>Threshold (V) (use typical value): <input id="vt"></label></p>
<output id="result"></output>

<script>
{
  function units(id) {
    const value = document.getElementById(id).value.trim();
    if (value.endsWith('m')) return 1e-3 * Number(value.slice(0, -1));
    if (value.endsWith('u')) return 1e-6 * Number(value.slice(0, -1));
    return Number(value);
  }

  function calculate() {
    const beta = Math.abs(1 / (units('rds') * (units('vgs') - units('vt'))));
    document.getElementById('result').textContent = 'beta = ' + beta;
  }

  document.querySelectorAll('input').forEach(input => input.addEventListener('input', calculate));
}
</script>
