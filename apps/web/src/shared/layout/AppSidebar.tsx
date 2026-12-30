'use client';

import { useEffect, useRef, useState, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSidebar } from '../context/SidebarContext';
import {
    ChevronDownIcon,
    CalenderIcon,
    HomeIcon,
    DocsIcon,
    GroupIcon,
    DollarLineIcon,
    PieChartIcon,
} from '../icons/index';
import { Logo } from '../assets/icons';
import { UserTypeEnum } from '../types/dtos';
import { useAuth } from '../store/useAuth';

type NavItem = {
    name: string;
    icon: React.ReactNode;
    path?: string;
    subItems?: { name: string; path: string; pro?: boolean; new?: boolean }[];
    public?: boolean;
    roles?: UserTypeEnum[];
};

const navItems: NavItem[] = [
    {
        icon: <HomeIcon />,
        name: 'Início',
        path: '/painel',
        public: true,
    },
    {
        icon: <CalenderIcon />,
        name: 'Eventos',
        path: '/painel/eventos',
        public: true,
    },
    {
        icon: <DocsIcon />,
        name: 'Planos',
        path: '/painel/planos',
        roles: [UserTypeEnum.ADMIN],
    },
    {
        icon: <DollarLineIcon />,
        name: 'Cupons',
        path: '/painel/cupons',
        roles: [UserTypeEnum.ADMIN],
    },
    {
        icon: <GroupIcon />,
        name: 'Usuários',
        path: '/painel/usuarios',
        roles: [UserTypeEnum.ADMIN],
    },
    {
        icon: <PieChartIcon />,
        name: 'Visitas e vendas',
        path: '/painel/visitas-e-vendas',
        roles: [UserTypeEnum.ADMIN],
    },
];

const othersItems: NavItem[] = [
    // {
    //     icon: <GridIcon />,
    //     name: 'Mocks',
    //     subItems: [
    //         { name: 'Calendar', path: '/painel/calendar' },
    //         { name: 'User Profile', path: '/painel/profile' },
    //         { name: 'Basic Tables', path: '/painel/basic-tables', pro: false },
    //         { name: 'Blank Page', path: '/painel/blank', pro: false },
    //         { name: '404 Error', path: '/painel/error-404', pro: false },
    //     ],
    // },
];

const AppSidebar: React.FC = () => {
    const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
    const user = useAuth(state => state.user);
    const pathname = usePathname();

    const renderMenuItems = (navItems: NavItem[], menuType: 'main' | 'others') => (
        <ul className="flex flex-col gap-4">
            {navItems.flatMap((nav, index) => {
                if (user && !nav.public && nav.roles && !nav.roles.includes(user.type)) {
                    return [];
                }

                return (
                    <li key={nav.name}>
                        {nav.subItems ? (
                            <button
                                onClick={() => handleSubmenuToggle(index, menuType)}
                                className={`menu-item group  ${
                                    openSubmenu?.type === menuType && openSubmenu?.index === index
                                        ? 'menu-item-active'
                                        : 'menu-item-inactive'
                                } cursor-pointer ${
                                    !isExpanded && !isHovered ? 'lg:justify-center' : 'lg:justify-start'
                                }`}
                            >
                                <span
                                    className={` ${
                                        openSubmenu?.type === menuType && openSubmenu?.index === index
                                            ? 'menu-item-icon-active'
                                            : 'menu-item-icon-inactive'
                                    }`}
                                >
                                    {nav.icon}
                                </span>
                                {(isExpanded || isHovered || isMobileOpen) && (
                                    <span className={`menu-item-text`}>{nav.name}</span>
                                )}
                                {(isExpanded || isHovered || isMobileOpen) && (
                                    <ChevronDownIcon
                                        className={`ml-auto w-5 h-5 transition-transform duration-200  ${
                                            openSubmenu?.type === menuType && openSubmenu?.index === index
                                                ? 'rotate-180 text-brand-500'
                                                : ''
                                        }`}
                                    />
                                )}
                            </button>
                        ) : (
                            nav.path && (
                                <Link
                                    href={nav.path}
                                    className={`menu-item group ${
                                        isActive(nav.path) ? 'menu-item-active' : 'menu-item-inactive'
                                    }`}
                                >
                                    <span
                                        className={`${
                                            isActive(nav.path)
                                                ? 'menu-item-icon-active'
                                                : 'menu-item-icon-inactive'
                                        }`}
                                    >
                                        {nav.icon}
                                    </span>
                                    {(isExpanded || isHovered || isMobileOpen) && (
                                        <span className={`menu-item-text`}>{nav.name}</span>
                                    )}
                                </Link>
                            )
                        )}
                        {nav.subItems && (isExpanded || isHovered || isMobileOpen) && (
                            <div
                                ref={el => {
                                    subMenuRefs.current[`${menuType}-${index}`] = el;
                                }}
                                className="overflow-hidden transition-all duration-300"
                                style={{
                                    height:
                                        openSubmenu?.type === menuType && openSubmenu?.index === index
                                            ? `${subMenuHeight[`${menuType}-${index}`]}px`
                                            : '0px',
                                }}
                            >
                                <ul className="mt-2 space-y-1 ml-9">
                                    {nav.subItems.map(subItem => (
                                        <li key={subItem.name}>
                                            <Link
                                                href={subItem.path}
                                                className={`menu-dropdown-item ${
                                                    isActive(subItem.path)
                                                        ? 'menu-dropdown-item-active'
                                                        : 'menu-dropdown-item-inactive'
                                                }`}
                                            >
                                                {subItem.name}
                                                <span className="flex items-center gap-1 ml-auto">
                                                    {subItem.new && (
                                                        <span
                                                            className={`ml-auto ${
                                                                isActive(subItem.path)
                                                                    ? 'menu-dropdown-badge-active'
                                                                    : 'menu-dropdown-badge-inactive'
                                                            } menu-dropdown-badge `}
                                                        >
                                                            new
                                                        </span>
                                                    )}
                                                    {subItem.pro && (
                                                        <span
                                                            className={`ml-auto ${
                                                                isActive(subItem.path)
                                                                    ? 'menu-dropdown-badge-active'
                                                                    : 'menu-dropdown-badge-inactive'
                                                            } menu-dropdown-badge `}
                                                        >
                                                            pro
                                                        </span>
                                                    )}
                                                </span>
                                            </Link>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </li>
                );
            })}
        </ul>
    );

    const [openSubmenu, setOpenSubmenu] = useState<{
        type: 'main' | 'others';
        index: number;
    } | null>(null);
    const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>({});
    const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});

    // Get all available paths from menu items
    const getAllPaths = useCallback(() => {
        const paths: string[] = [];
        [...navItems, ...othersItems].forEach(item => {
            if (item.path) {
                paths.push(item.path);
            }
            if (item.subItems) {
                item.subItems.forEach(subItem => {
                    paths.push(subItem.path);
                });
            }
        });
        return paths;
    }, []);

    const isActive = useCallback(
        (path: string) => {
            // Exact match
            if (pathname === path) return true;

            // Check if current path is a child route
            if (pathname.startsWith(path + '/')) {
                // Check if there's a more specific path that also matches
                const allPaths = getAllPaths();
                const hasMoreSpecificMatch = allPaths.some(
                    otherPath =>
                        otherPath !== path &&
                        otherPath.length > path.length &&
                        (pathname === otherPath || pathname.startsWith(otherPath + '/')),
                );
                return !hasMoreSpecificMatch;
            }

            return false;
        },
        [pathname, getAllPaths],
    );

    useEffect(() => {
        // Check if the current path matches any submenu item
        let submenuMatched = false;
        ['main', 'others'].forEach(menuType => {
            const items = menuType === 'main' ? navItems : othersItems;
            items.forEach((nav, index) => {
                if (nav.subItems) {
                    nav.subItems.forEach(subItem => {
                        if (isActive(subItem.path)) {
                            setOpenSubmenu({
                                type: menuType as 'main' | 'others',
                                index,
                            });
                            submenuMatched = true;
                        }
                    });
                }
            });
        });

        // If no submenu item matches, close the open submenu
        if (!submenuMatched) {
            setOpenSubmenu(null);
        }
    }, [pathname, isActive]);

    useEffect(() => {
        // Set the height of the submenu items when the submenu is opened
        if (openSubmenu !== null) {
            const key = `${openSubmenu.type}-${openSubmenu.index}`;
            if (subMenuRefs.current[key]) {
                setSubMenuHeight(prevHeights => ({
                    ...prevHeights,
                    [key]: subMenuRefs.current[key]?.scrollHeight || 0,
                }));
            }
        }
    }, [openSubmenu]);

    const handleSubmenuToggle = (index: number, menuType: 'main' | 'others') => {
        setOpenSubmenu(prevOpenSubmenu => {
            if (prevOpenSubmenu && prevOpenSubmenu.type === menuType && prevOpenSubmenu.index === index) {
                return null;
            }
            return { type: menuType, index };
        });
    };

    return (
        <aside
            className={`fixed mt-16 flex flex-col lg:mt-0 top-0 px-5 left-0 bg-white dark:bg-matte-black dark:border-champagne-dark text-gray-900 h-screen transition-all duration-300 ease-in-out z-50 border-r border-gray-200
        ${isExpanded || isMobileOpen ? 'w-[290px]' : isHovered ? 'w-[290px]' : 'w-[90px]'}
        ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0`}
            onMouseEnter={() => !isExpanded && setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            <div className={`py-8 flex  ${!isExpanded && !isHovered ? 'lg:justify-center' : 'justify-start'}`}>
                <Link href="/">
                    {isExpanded || isHovered || isMobileOpen ? (
                        <div className="flex flex-row justify-center items-center gap-2 ">
                            <Logo className="mb-1" width={32} height={32} />
                            <p className="text-3xl text-gray-400 dark:text-white/60 font-nanum-brush">
                                Qinstante
                            </p>
                        </div>
                    ) : (
                        <Logo width={32} height={32} />
                    )}
                </Link>
            </div>
            <div className="flex flex-col overflow-y-auto duration-300 ease-linear no-scrollbar">
                <nav className="mb-6">
                    <div className="flex flex-col gap-4">
                        <div>
                            <h2
                                className={`mb-4 text-xs uppercase flex leading-[20px] text-gray-400 ${
                                    !isExpanded && !isHovered ? 'lg:justify-center' : 'justify-start'
                                }`}
                            >
                                {/* {isExpanded || isHovered || isMobileOpen ? '' : <HorizontaLDots />} */}
                            </h2>
                            {renderMenuItems(navItems, 'main')}
                        </div>

                        <div className="">
                            <h2
                                className={`mb-4 text-xs uppercase flex leading-[20px] text-gray-400 ${
                                    !isExpanded && !isHovered ? 'lg:justify-center' : 'justify-start'
                                }`}
                            >
                                {/* {isExpanded || isHovered || isMobileOpen ? '' : <HorizontaLDots />} */}
                            </h2>
                            {renderMenuItems(othersItems, 'others')}
                        </div>
                    </div>
                </nav>
            </div>
        </aside>
    );
};

export default AppSidebar;
