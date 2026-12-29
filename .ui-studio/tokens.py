"""The project's design tokens. Copy the real values from the product's theme (CSS variables, theme.ts,
tailwind.config) when it has one; the engine reads only the names below."""

FONT = 'Inter'

_light = dict(ivory='#F1E5C7', sage='#709480', highlight='#E8C661',
    page='#F6F4EB', surface='#FFFFFF', sunken='#F1F1EE', border='#E4E3DF', borderStrong='#D3D2CD',
    ink='#142F28', text='#2B2D31', dim='#6A6E75', faint='#9A9EA5',
    brand='#115847', brandHover='#103E34', brandSoft='#DFEBDF', brandText='#103E34', onBrand='#FFFFFF',
    gray='#4D5158', graySoft='#EFEFEC', red='#B43C1A', redSoft='#FBECE7', amber='#A85F06', amberSoft='#FBF1E2',
    green='#2C7449', greenSoft='#E7F3EC', blue='#115847', blueSoft='#DFEBDF', violet='#6B4FA3', violetSoft='#F0ECF8',
)
_dark = dict(
    page='#111214', surface='#1A1C1F', sunken='#232529', border='#2C2F34', borderStrong='#3B3F45',
    ink='#EDEDEB', text='#D5D6D8', dim='#9DA1A8', faint='#6F747B',
    brand='#5B8AD6', brandHover='#6E99DE', brandSoft='#18243A', brandText='#9DB9E8', onBrand='#0B1220',
    gray='#B4B8BE', graySoft='#26282C', red='#EC7D60', redSoft='#3A1D15', amber='#E3A457', amberSoft='#33260F',
    green='#62C28A', greenSoft='#15301F', blue='#86A8E3', blueSoft='#18243A', violet='#AE97DE', violetSoft='#272040',
)
COLORS = {'light': _light, 'dark': _dark}
# Tones for badges, alerts and avatars: each needs <tone> and <tone>Soft (and optionally <tone>Text).
TONES = ('gray', 'brand', 'red', 'amber', 'green', 'blue', 'violet')
CANVAS = '#E9E8E4'          # the design tool's page background, around the frames
SCRIM = '#18191B59'
# Colours written by hand in screens (upper case) and their dark twins.
REMAP = {'#E9E8E4': '#0A0B0C', '#18191B59': '#000000A6'}
SHADOWS = {
    'sm': [dict(color='#1A1A1A0F', x=0, y=1, blur=2)],
    'md': [dict(color='#1A1A1A14', x=0, y=8, blur=24, spread=-4), dict(color='#1A1A1A0D', x=0, y=1, blur=3)],
}
# Words the kit writes by itself, in the product's language.
LABELS = {'cancel': 'Cancelar', 'save': 'Salvar', 'close': 'Fechar'}

EIXO = dict(page='#101619',panel='#192127',ink='#FFFFFF',dim='#AFBCC6',
            accent='#C1FA60',light='#F8FAFA',dark='#9CA9AF',line='#354149',
            black='#141A1D',danger='#FF968C')
