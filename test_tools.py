from tools_impl import calculate

def test_large():
    assert calculate('987654321 * 123456789') == str(987654321 * 123456789)
def test_precedence():
    assert calculate('2+3*4') == '14'
def test_zero():
    assert calculate('10/0').startswith('ERROR:')
def test_unsafe():
    assert calculate('__import__("os")').startswith('ERROR:')
def test_bound():
    assert calculate('2**100000').startswith('ERROR:')
