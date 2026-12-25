"""Langkah 1. Simpan bobot MobileNetV4 sebagai float16. Hitungannya tetap float32.

Pakai: python 1_setengah.py MAP"""
import sys, os, numpy as np, onnx, onnxruntime as ort
from onnx import numpy_helper, helper, TensorProto
J = sys.argv[1] + '/jaring/'
m = onnx.load(J + 'small_potong.onnx')
g = m.graph
baru = []
cast = []
for t in g.initializer:
    if t.data_type == TensorProto.FLOAT and np.prod(t.dims) > 64:
        a = numpy_helper.to_array(t).astype(np.float16)
        n = t.name
        baru.append(numpy_helper.from_array(a, n + '_h'))
        cast.append(helper.make_node('Cast', [n + '_h'], [n], to=TensorProto.FLOAT))
    else:
        baru.append(t)
baru = [onnx.TensorProto.FromString(b.SerializeToString()) for b in baru]
node = [onnx.NodeProto.FromString(n.SerializeToString()) for n in g.node]
del g.initializer[:]
g.initializer.extend(baru)
del g.node[:]
g.node.extend(cast + node)
onnx.checker.check_model(m)
onnx.save(m, J + 'small_f16.onnx')
a = ort.InferenceSession(J + 'small_potong.onnx')
b = ort.InferenceSession(J + 'small_f16.onnx')
x = np.random.default_rng(1).normal(size=(4, 1, 3, 224, 224)).astype(np.float32)
r = []
for k in x:
    u = a.run(None, {'pixel_values': k})[0]
    v = b.run(None, {'pixel_values': k})[0]
    r.append((np.corrcoef(u.ravel(), v.ravel())[0, 1], np.abs(u - v).max(), np.abs(u).max()))
print(np.array(r).round(5).tolist(), os.path.getsize(J + 'small_f16.onnx') // 1000, 'KB', u.shape)
