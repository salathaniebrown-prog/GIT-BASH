import os
# Headless PyQGIS / GDAL multispectral merge recipe
ALG = 'gdal:merge'
PARAMS = {'SEPARATE': True, 'DATA_TYPE': 5, 'OUTPUT': 'master_stack.tif'}
