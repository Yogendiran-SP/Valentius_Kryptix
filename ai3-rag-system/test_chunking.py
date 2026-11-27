import re
import unittest
from chunking import split_text

class WordTokenizer:
    # Test double; production uses the actual BGE tokenizer.
    def __call__(self,text,**kwargs):
        return {'offset_mapping':[m.span() for m in re.finditer(r'\S+',text)]}

class TestChunking(unittest.TestCase):
    def test_overlap_and_coverage(self):
        text=' '.join(f'word{i}' for i in range(1000))
        chunks=list(split_text(text,WordTokenizer()))
        self.assertEqual(chunks[0][1],400)
        self.assertEqual(chunks[0][0].split()[-60:],chunks[1][0].split()[:60])
        self.assertEqual(chunks[-1][0].split()[-1],'word999')
        self.assertTrue(all(n<=400 for _,n in chunks))
    def test_empty(self):
        self.assertEqual(list(split_text('  ',WordTokenizer())),[])
    def test_invalid_overlap(self):
        with self.assertRaises(ValueError):
            list(split_text('text',WordTokenizer(),size=10,overlap=10))
    def test_sentence_boundary(self):
        text=' '.join(['word']*349+['end.']+['next']*200)
        chunks=list(split_text(text,WordTokenizer()))
        self.assertEqual(chunks[0][1],350)
        self.assertTrue(chunks[0][0].endswith('end.'))

if __name__ == '__main__':
    unittest.main()
