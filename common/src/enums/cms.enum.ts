// Source Types (what content to show)
export enum SourceTypeEnum {
    PRODUCT = 'PRODUCT',
    CATEGORY = 'CATEGORY',
    BANNER = 'BANNER',
    UGC_USER = 'UGC_USER',
    UGC_REEL = 'UGC_REEL',
}

// Display Types
export enum DisplayTypeEnum {
    SLIDER = 'SLIDER',
    HORIZONTAL_LIST = 'HORIZONTAL_LIST',
    GRID = 'GRID',
    SINGLE_SLIDE = 'SINGLE_SLIDE',
}

// CTA Types
export enum CtaTypeEnum {
    TEXT_BUTTON = 'TEXT_BUTTON',
    ICON_BUTTON = 'ICON_BUTTON',
}

// Action Types (where CTA navigates)
export enum ActionTypeEnum {
    CATEGORY = 'CATEGORY',
    BRAND = 'BRAND',
    SEARCH = 'SEARCH',
    IN_APP_PAGE = 'IN_APP_PAGE',
    UGC_USER = 'UGC_USER',
    UGC_REEL = 'UGC_REEL',
}

// Text Styling
export enum TextAlignEnum {
    LEFT = 'LEFT',
    CENTER = 'CENTER',
    RIGHT = 'RIGHT',
}

export enum FontStyleEnum {
    NORMAL = 'NORMAL',
    MEDIUM = 'MEDIUM',
    BOLD = 'BOLD',
    SEMI_BOLD = 'SEMI_BOLD',
}

export enum GradientDirectionEnum {
    TO_BOTTOM = 'TO_BOTTOM',
    TO_TOP = 'TO_TOP',
    TO_RIGHT = 'TO_RIGHT',
    TO_LEFT = 'TO_LEFT',
}

// Banner Enums
export enum PlatformEnum {
    CUSTOMER = 'CUSTOMER',
    VENDOR = 'VENDOR',
    ADMIN = 'ADMIN',
}

export enum BannerTypeEnum {
    SPONSORED = 'SPONSORED',
    ORGANIC = 'ORGANIC',
}

export enum BannerRatioEnum {
    '16:9' = '16:9',
    '4:3' = '4:3',
    '3:2' = '3:2',
    '2:1' = '2:1',
    '1:1' = '1:1',
}

export enum ScreenTypeEnum {
    HOME = 'HOME',
    CART = 'CART',
    CHECKOUT = 'CHECKOUT',
    PRODUCT_DETAIL = 'PRODUCT_DETAIL',
    CATEGORY = 'CATEGORY',
    PROFILE = 'PROFILE',
    ORDERS = 'ORDERS',
}

export enum PaymentStatusEnum {
    PENDING = 'PENDING',
    PAID = 'PAID',
}
