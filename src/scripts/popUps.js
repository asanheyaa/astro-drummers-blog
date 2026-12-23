import {lockScroll,lenis,unlockScroll} from './lenis-init.js';

export function initPopUpFunctions() {
	const popUps=document.querySelectorAll('[data-pop-up]');
	if(popUps) {
		popUps.forEach(popUp => {
			const popUpId=popUp.dataset.popUp
			const triggers=document.querySelectorAll(`[data-pop-up-trigger="${popUpId}"]`);
			const closeButton=document.querySelector(`[data-pop-up-close="${popUpId}"]`)
			const path=popUp.querySelector(`[data-pop-up-back="${popUpId}"] path`);
			const dStart=path.getAttribute('d');
			const dEnd=popUp.getAttribute('data-opening');
			const speed=parseInt(popUp.getAttribute('data-speed'),10)||400;
			const anchorLinks=getLocalAnchorLinks();
			let isOpen=false;
			let currentAnimation=null;

			const commitPath=(d) => {
				path.setAttribute('d',d);
				if(currentAnimation) {
					currentAnimation.cancel();
					currentAnimation=null;
				}
			};
			if(triggers) {
				triggers.forEach(trigger => {
					trigger.addEventListener('click',() => {
						if(currentAnimation&&currentAnimation.playState==='running') {
							currentAnimation.cancel();
						}

						if(!isOpen) {
							openPopup()
						}
					});
					if(anchorLinks) {
						anchorLinks.forEach(anchorLink => {
							anchorLink.addEventListener('click',(e) => {
								e.preventDefault();

								closePopup()

								setTimeout(() => {
									const targetID=anchorLink.hash.slice(1);
									const targetElement=document.getElementById(targetID);

									scrollTo(targetElement)

								},500);
							})
						});
					}

					closeButton.addEventListener('click',closePopup)

					function closePopup() {
						popUp.classList.remove('_active');
						unlockScroll()
						currentAnimation=path.animate(
							[
								{d: `path("${dEnd}")`},
								{d: `path("${dStart}")`}
							],
							{
								duration: speed,
								delay: 100,
								easing: 'ease-in-out',
								fill: 'forwards'
							}
						);

						currentAnimation.onfinish=() => commitPath(dStart);
						isOpen=false;
					}
					function openPopup() {
						trigger.classList.add('_active');
						popUp.classList.add('_active');
						lockScroll()
						currentAnimation=path.animate(
							[
								{d: `path("${dStart}")`},
								{d: `path("${dEnd}")`}
							],
							{
								duration: speed,
								easing: 'ease-in-out',
								fill: 'forwards'
							}
						);

						currentAnimation.onfinish=() => commitPath(dEnd);
						isOpen=true;
						const isSearchPopup = popUp.dataset.popUp === 'search'
						if (isSearchPopup){
							const serchBar = popUp.querySelector('.search__input')
							setTimeout(() => {
								serchBar.focus();
							}, 500);
						}
					}

				});
			}



			function getLocalAnchorLinks() {
				const currentPath=window.location.pathname;
				const allLinks=popUp.querySelectorAll('a');

				return Array.from(allLinks).filter(link => {
					const hasHash=link.hash&&link.hash!=='#';
					const isSamePage=link.pathname===currentPath;

					return hasHash&&isSamePage;
				});
			}


		});
	}

}

const LEAVE_MS = 150;
const ENTER_MS = 150;
const STAGGER_MS = 30;
const MOVE_MS = 300;
const EASE = 'cubic-bezier(0.22, 0.61, 0.36, 1)';

let currentCategory = null;
let leaveTimer = null;
let cleanupTimer = null;
let moveAnimations = [];

const prefersReducedMotion = () =>
	window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function applyFilter(category) {
	if (category === currentCategory) return;
	currentCategory = category;

	clearTimeout(leaveTimer);
	clearTimeout(cleanupTimer);

	moveAnimations.forEach((a) => a.cancel());
	moveAnimations = [];

	const all = [...document.querySelectorAll('[data-filter-id]')];

	all.forEach((el) => {
		el.classList.remove('--leaving', '--enter', '--entering');
		el.style.transitionDelay = '';
	});

	const shouldShow = (el) => category === 'all' || el.dataset.filterId === category;

	const leaving = all.filter((el) => el.classList.contains('--show') && !shouldShow(el));
	const entering = all.filter((el) => !el.classList.contains('--show') && shouldShow(el));
	const staying = all.filter((el) => el.classList.contains('--show') && shouldShow(el));

	leaving.forEach((el) => el.classList.add('--leaving'));

	leaveTimer = setTimeout(() => {
		const firstRects = new Map(staying.map((el) => [el, el.getBoundingClientRect()]));

		leaving.forEach((el) => el.classList.remove('--show', '--leaving'));
		entering.forEach((el) => el.classList.add('--show', '--enter'));

		// LAST + INVERT + PLAY
		if (!prefersReducedMotion()) {
			staying.forEach((el) => {
				const first = firstRects.get(el);
				const last = el.getBoundingClientRect();
				const dx = first.left - last.left;
				const dy = first.top - last.top;

				if (Math.abs(dx) < 1 && Math.abs(dy) < 1) return;

				const anim = el.animate(
					[
						{ transform: `translate(${dx}px, ${dy}px)` },
						{ transform: 'translate(0, 0)' },
					],
					{ duration: MOVE_MS, easing: EASE }
				);
				moveAnimations.push(anim);
			});
		}

		requestAnimationFrame(() => {
			entering.forEach((el, i) => {
				el.style.transitionDelay = `${i * STAGGER_MS}ms`;
				el.classList.remove('--enter');
				el.classList.add('--entering');
			});
		});

		cleanupTimer = setTimeout(() => {
			entering.forEach((el) => {
				el.classList.remove('--entering');
				el.style.transitionDelay = '';
			});
		}, ENTER_MS + entering.length * STAGGER_MS + 50);
	}, leaving.length ? LEAVE_MS : 0);
}


// ==================================================


const isMobile=() => window.matchMedia('(max-width: 767.98px)').matches;

function closeBody(body) {
	if(!body.classList.contains('_active')) return;

	const type=body.closest('[data-dropdown]')?.dataset.dropdown;

	body.style.overflow='hidden';
	body.style.maxHeight='0px';
	body.classList.remove('_active');

	if(isMobile()&&type!=='horizontal') unlockScroll();
}

function dropDownsCollapse(e) {
	const target=e.target;

	document.querySelectorAll('[data-dropdown]').forEach((dropDown) => {
		const body=dropDown.querySelector('[data-dropdown-body]');
		if(!body) return;

		const isCloseButtonClick=
			target.closest('[data-dropdown-close]')&&dropDown.contains(target);
		const isOutsideWrapper=
			target.closest('[data-dropdown-wrapper]')!==
			dropDown.querySelector('[data-dropdown-wrapper]');

		if(isCloseButtonClick||isOutsideWrapper) closeBody(body);
	});
}

export function initDropdowns() {
	const dropDowns=document.querySelectorAll('[data-dropdown]');
	if(!dropDowns.length) return;

	dropDowns.forEach((dropDown) => {
		const trigger=dropDown.querySelector('[data-dropdown-trigger]');
		const body=dropDown.querySelector('[data-dropdown-body]');
		if(!trigger||!body) return;

		const type=dropDown.dataset.dropdown;
		const property=type==='horizontal'? 'max-width':'max-height';

		trigger.addEventListener('click',(e) => {
			e.stopPropagation();

			if(body.classList.contains('_active')) {
				closeBody(body);
				return;
			}

			document
				.querySelectorAll('[data-dropdown-body]._active')
				.forEach((other) => {
					if(other!==body&&!other.contains(dropDown)) closeBody(other);
				});

			body.style.overflow='hidden';
			body.classList.add('_active');
			body.style.maxHeight=`${Math.min(body.scrollHeight,440)}px`;

			const enableScroll=(ev) => {
				if(ev.propertyName!==property) return;
				body.removeEventListener('transitionend',enableScroll);
				if(body.classList.contains('_active')) body.style.overflow='auto';
			};
			body.addEventListener('transitionend',enableScroll);

			if(isMobile()&&type!=='horizontal') lockScroll();
		});

		if(dropDown.hasAttribute('data-filter')) {
			const buttonValue=trigger.querySelector('[data-dropdown-value]');

			dropDown.addEventListener('click',(e) => {
				const item=e.target.closest('[data-filter-category]');
				if(!item||!dropDown.contains(item)) return;

				applyFilter(item.dataset.filterCategory);
				if(buttonValue) buttonValue.textContent=item.textContent.trim();
			});
		}
	});

	document.removeEventListener('click',dropDownsCollapse);
	document.addEventListener('click',dropDownsCollapse);
}